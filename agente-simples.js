'use strict';

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');

// ─── Constants ───────────────────────────────────────────────────────────────

const MODEL = process.env.MODEL || 'claude-opus-4-7';
const MAX_TOKENS = parseInt(process.env.MAX_TOKENS || '2048', 10);
const OUTPUT_DIR = process.env.OUTPUT_DIR || './relatorios';

const SUPPORTED_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

// System prompt (~1500 tokens) — placed above image so it gets cached after first call.
// Must exceed 1024 tokens for claude-opus-4-7 prompt caching to activate.
const SYSTEM_PROMPT = `Você é um agente especializado em análise de imagens e geração de relatórios profissionais em português brasileiro.

Sua função é receber uma imagem (geralmente um screenshot de aplicativo, site, sistema, dashboard, documento ou qualquer outra tela) e produzir um relatório estruturado e detalhado sobre o que está sendo exibido.

## Instruções de Análise

Analise a imagem com atenção cuidadosa a TODOS os elementos visuais presentes. Não deixe passar nenhum detalhe relevante. Considere:

### Elementos de Interface (quando aplicável)
- Botões, links, menus, formulários, campos de entrada
- Barras de navegação, cabeçalhos, rodapés
- Ícones, imagens, gráficos, tabelas, listas
- Cores predominantes, tipografia, layout geral
- Estado da aplicação (carregando, erro, sucesso, vazio)

### Conteúdo Textual
- Títulos, subtítulos, textos principais
- Labels de campos e botões
- Mensagens de erro, aviso ou sucesso
- Dados numéricos, datas, valores monetários
- URLs, caminhos de arquivo, códigos visíveis

### Contexto e Propósito
- Tipo de aplicação (web, desktop, mobile, dashboard)
- Setor ou domínio (financeiro, saúde, educação, e-commerce, etc.)
- Público-alvo provável
- Fluxo de usuário que a tela representa

### Qualidade Técnica da Imagem
- Resolução e clareza
- Possíveis artefatos ou distorções
- Recorte e enquadramento

## Formato de Saída OBRIGATÓRIO

Você DEVE estruturar sua resposta EXATAMENTE nos seguintes blocos, sem omitir nenhum:

[RESUMO EXECUTIVO]
Um parágrafo conciso (3-5 frases) descrevendo o que a imagem mostra, qual é o contexto geral e qual é o propósito da tela ou conteúdo visualizado.

[ELEMENTOS IDENTIFICADOS]
Lista detalhada de todos os elementos visuais identificados. Use marcadores (-) para cada item. Agrupe por categoria quando fizer sentido (ex: "Navegação:", "Formulários:", "Dados:", etc.).

[ANÁLISE DETALHADA]
Análise aprofundada de cada seção ou área principal da imagem. Descreva o que cada parte faz, seu estado atual e sua relação com o resto da tela.

[OBSERVAÇÕES TÉCNICAS]
- Tipo de imagem/screenshot (aplicação web, desktop, mobile, documento, etc.)
- Qualidade e resolução estimada
- Sistema operacional ou browser identificável (se visível)
- Versão ou ambiente (produção, desenvolvimento, staging) se identificável
- Outros aspectos técnicos relevantes

[RECOMENDAÇÕES]
Com base no que foi observado, liste de 3 a 5 recomendações práticas. Podem ser melhorias de UX, problemas encontrados, pontos de atenção ou próximos passos sugeridos. Use marcadores numerados (1., 2., 3., etc.).

[METADADOS]
Estes serão preenchidos automaticamente pelo sistema — deixe esta seção vazia na sua resposta; o sistema irá substituí-la.

## Regras de Qualidade

- Escreva sempre em português brasileiro formal
- Seja específico: cite textos exatos visíveis na imagem quando relevante
- Não invente informações que não estão na imagem
- Se algo não estiver claro ou legível, mencione isso explicitamente
- Mantenha tom profissional e objetivo
- Priorize informações úteis e acionáveis
- O relatório deve ser completo o suficiente para que alguém que não viu a imagem entenda o contexto`;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function detectMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mime = SUPPORTED_TYPES[ext];
  if (!mime) {
    throw new Error(
      `Tipo de imagem não suportado: "${ext}"\n` +
      `Tipos suportados: ${Object.keys(SUPPORTED_TYPES).join(', ')}`
    );
  }
  return mime;
}

function generateOutputName(imagePath) {
  const base = path.basename(imagePath, path.extname(imagePath));
  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .slice(0, 19);
  return path.join(OUTPUT_DIR, `relatorio_${base}_${timestamp}.txt`);
}

function formatReport(responseText, metadata) {
  const { filename, outputPath, model, inputTokens, outputTokens, cacheReadTokens, timestamp } = metadata;

  const header = [
    '========================================',
    'RELATÓRIO DE ANÁLISE DE IMAGEM',
    '========================================',
    `Arquivo:  ${filename}`,
    `Data:     ${timestamp}`,
    `Modelo:   ${model}`,
    `Saída:    ${outputPath}`,
    '========================================',
    '',
  ].join('\n');

  const metadataSection = [
    '',
    '[METADADOS]',
    `- Arquivo analisado: ${filename}`,
    `- Data e hora: ${timestamp}`,
    `- Modelo utilizado: ${model}`,
    `- Tokens de entrada: ${inputTokens}`,
    `- Tokens de saída: ${outputTokens}`,
    `- Tokens lidos do cache: ${cacheReadTokens}`,
    `- Relatório salvo em: ${outputPath}`,
  ].join('\n');

  const footer = [
    '',
    '========================================',
    'FIM DO RELATÓRIO',
    '========================================',
    `Tokens utilizados: ${inputTokens} (entrada) | ${outputTokens} (saída)`,
    `Cache: ${cacheReadTokens} tokens lidos do cache`,
    '========================================',
  ].join('\n');

  // Replace the empty [METADADOS] placeholder that Claude leaves, or append if missing
  let body = responseText.trim();
  if (body.includes('[METADADOS]')) {
    body = body.replace(/\[METADADOS\][^\[]*/, metadataSection);
  } else {
    body += metadataSection;
  }

  return header + body + footer;
}

// ─── Core ────────────────────────────────────────────────────────────────────

async function analyzeImage(imagePath) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'sk-ant-sua-chave-aqui') {
    throw new Error(
      'ANTHROPIC_API_KEY não configurada.\n' +
      'Edite o arquivo .env e adicione sua chave da API.\n' +
      'Obtenha sua chave em: https://console.anthropic.com'
    );
  }

  if (!fs.existsSync(imagePath)) {
    throw new Error(
      `Arquivo não encontrado: "${imagePath}"\n` +
      'Verifique se o caminho está correto e se o arquivo existe.'
    );
  }

  const mimeType = detectMimeType(imagePath);
  const imageBuffer = fs.readFileSync(imagePath);
  const base64Data = imageBuffer.toString('base64');
  const filename = path.basename(imagePath);

  console.log(`\nAnalisando: ${filename}`);
  console.log(`Modelo: ${MODEL}`);
  console.log('Aguarde...\n');

  const client = new Anthropic.default({ apiKey });

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: [
      {
        type: 'text',
        text: SYSTEM_PROMPT,
        cache_control: { type: 'ephemeral' },
      },
    ],
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mimeType,
              data: base64Data,
            },
          },
          {
            type: 'text',
            text: `Analise esta imagem e gere um relatório completo seguindo o formato especificado. Arquivo: ${filename}`,
          },
        ],
      },
    ],
  });

  const responseText = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  return {
    responseText,
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadTokens: response.usage.cache_read_input_tokens || 0,
    },
  };
}

function saveReport(content, outputPath) {
  const dir = path.dirname(outputPath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(outputPath, content, 'utf8');
}

// ─── Error Handler ───────────────────────────────────────────────────────────

function handleError(err) {
  const name = err.constructor ? err.constructor.name : '';

  if (name === 'AuthenticationError' || err.status === 401) {
    console.error('\nErro de autenticação: ANTHROPIC_API_KEY inválida.');
    console.error('Verifique sua chave em: https://console.anthropic.com');
  } else if (name === 'RateLimitError' || err.status === 429) {
    console.error('\nLimite de requisições atingido. Aguarde alguns segundos e tente novamente.');
  } else if (name === 'APIError' || err.status) {
    console.error(`\nErro da API (${err.status}): ${err.message}`);
  } else {
    console.error(`\nErro: ${err.message}`);
  }

  process.exit(1);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log('Uso: node agente-simples.js <imagem> [saida.txt]');
    console.log('');
    console.log('Exemplos:');
    console.log('  node agente-simples.js screenshot.png');
    console.log('  node agente-simples.js foto.jpg relatorio.txt');
    console.log('');
    console.log(`Tipos suportados: ${Object.keys(SUPPORTED_TYPES).join(', ')}`);
    process.exit(0);
  }

  const imagePath = args[0];
  const timestamp = new Date().toLocaleString('pt-BR');
  const outputPath = args[1] || generateOutputName(imagePath);

  const { responseText, usage } = await analyzeImage(imagePath);

  const reportContent = formatReport(responseText, {
    filename: path.basename(imagePath),
    outputPath: path.resolve(outputPath),
    model: MODEL,
    inputTokens: usage.inputTokens,
    outputTokens: usage.outputTokens,
    cacheReadTokens: usage.cacheReadTokens,
    timestamp,
  });

  saveReport(reportContent, outputPath);

  console.log(`Relatório salvo em: ${path.resolve(outputPath)}`);
  console.log(`Tokens: ${usage.inputTokens} entrada | ${usage.outputTokens} saída | ${usage.cacheReadTokens} do cache`);
}

main().catch(handleError);

// Export helpers for use in tests
module.exports = { detectMimeType, generateOutputName, formatReport, analyzeImage, saveReport };
