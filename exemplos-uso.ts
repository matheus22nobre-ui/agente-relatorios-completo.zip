/**
 * 6 exemplos práticos de uso do Agente de Relatórios
 * Execute: ts-node exemplos-uso.ts
 */

import {
  analyzeImage,
  saveReport,
  formatAs,
  analyzeDirectory,
  AgendadorRelatorios,
  GoogleDriveUploader,
  Logger,
} from './relatorio-agente-producao';
import Anthropic from '@anthropic-ai/sdk';

// ─── Exemplo 1: Uso básico ────────────────────────────────────────────────────
async function exemplo1_basico() {
  console.log('\n=== Exemplo 1: Uso Básico ===');
  console.log('Analisa uma imagem e salva o relatório em .txt');

  const { report, metadata } = await analyzeImage('./screenshot.png');
  await saveReport(report, metadata.outputPath);

  console.log(`Relatório salvo em: ${metadata.outputPath}`);
  console.log(`Tokens utilizados: ${metadata.inputTokens + metadata.outputTokens}`);
}

// ─── Exemplo 2: Agendamento ───────────────────────────────────────────────────
async function exemplo2_agendamento() {
  console.log('\n=== Exemplo 2: Agendamento ===');
  console.log('Gera relatórios a cada 5 minutos automaticamente');

  const logger = new Logger('./agente-agendado.log');
  const agendador = new AgendadorRelatorios(logger);

  // Inicia análise a cada 5 minutos (300000 ms)
  agendador.start('./monitoramento.png', 5 * 60 * 1000, { format: 'txt' });

  console.log('Agendador iniciado. Pressione Ctrl+C para parar.');
  console.log('(Este exemplo ficaria rodando em produção — parando após 10s para demonstração)');

  await new Promise((resolve) => setTimeout(resolve, 10000));
  agendador.stop();
  console.log('Agendador parado.');
}

// ─── Exemplo 3: Google Drive ──────────────────────────────────────────────────
async function exemplo3_google_drive() {
  console.log('\n=== Exemplo 3: Upload para Google Drive ===');
  console.log('Analisa imagem e faz upload do relatório para o Drive');

  const GOOGLE_ACCESS_TOKEN = process.env.GOOGLE_ACCESS_TOKEN || '';
  if (!GOOGLE_ACCESS_TOKEN) {
    console.log('GOOGLE_ACCESS_TOKEN não configurado — pulando exemplo.');
    return;
  }

  const { report, metadata } = await analyzeImage('./screenshot.png', { format: 'txt' });
  await saveReport(report, metadata.outputPath);

  const uploader = new GoogleDriveUploader(GOOGLE_ACCESS_TOKEN);
  const fileId = await uploader.upload(metadata.outputPath);

  console.log(`Relatório enviado ao Google Drive! ID: ${fileId}`);
  console.log(`Acesse em: https://drive.google.com/file/d/${fileId}`);
}

// ─── Exemplo 4: Processamento em lote ────────────────────────────────────────
async function exemplo4_lote() {
  console.log('\n=== Exemplo 4: Processamento em Lote ===');
  console.log('Analisa todas as imagens de um diretório');

  const logger = new Logger('./agente-lote.log');

  // Processa todas as imagens na pasta ./capturas
  await analyzeDirectory('./capturas', { format: 'txt', logger });

  console.log('Processamento em lote concluído!');
  console.log('Relatórios salvos na pasta ./relatorios');
}

// ─── Exemplo 5: Múltiplos formatos ───────────────────────────────────────────
async function exemplo5_formatos() {
  console.log('\n=== Exemplo 5: Múltiplos Formatos de Saída ===');
  console.log('Gera relatório em TXT, Markdown e JSON ao mesmo tempo');

  const { report: baseTxt, metadata } = await analyzeImage('./screenshot.png', { format: 'txt' });

  // TXT (padrão)
  await saveReport(baseTxt, './relatorios/relatorio.txt');
  console.log('Salvo: ./relatorios/relatorio.txt');

  // Markdown — reformata o mesmo conteúdo
  const mdContent = formatAs(baseTxt, 'markdown', metadata);
  await saveReport(mdContent, './relatorios/relatorio.md');
  console.log('Salvo: ./relatorios/relatorio.md');

  // JSON — estruturado com metadados
  const jsonContent = formatAs(baseTxt, 'json', metadata);
  await saveReport(jsonContent, './relatorios/relatorio.json');
  console.log('Salvo: ./relatorios/relatorio.json');

  console.log('\nTodos os formatos gerados com sucesso!');
}

// ─── Exemplo 6: Tratamento de erros avançado ─────────────────────────────────
async function exemplo6_erros() {
  console.log('\n=== Exemplo 6: Tratamento de Erros Avançado ===');
  console.log('Demonstra como lidar com diferentes tipos de erro da API');

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  try {
    const { report, metadata } = await analyzeImage('./screenshot.png');
    await saveReport(report, metadata.outputPath);
    console.log('Análise concluída com sucesso!');
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      console.error('Chave de API inválida ou expirada.');
      console.error('Verifique sua ANTHROPIC_API_KEY no arquivo .env');
    } else if (err instanceof Anthropic.RateLimitError) {
      console.error('Limite de requisições atingido.');
      console.error('Aguarde alguns segundos e tente novamente.');
      console.error('Considere adicionar withRetry() para tentativas automáticas.');
    } else if (err instanceof Anthropic.APIError) {
      console.error(`Erro da API (status ${err.status}): ${err.message}`);
    } else if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      console.error('Arquivo de imagem não encontrado.');
      console.error('Verifique se o caminho está correto.');
    } else {
      console.error('Erro inesperado:', (err as Error).message);
    }
  } finally {
    console.log('Bloco finally executado — limpeza de recursos aqui.');
  }
}

// ─── Runner ──────────────────────────────────────────────────────────────────

async function main() {
  const arg = process.argv[2];

  const exemplos: Record<string, () => Promise<void>> = {
    '1': exemplo1_basico,
    '2': exemplo2_agendamento,
    '3': exemplo3_google_drive,
    '4': exemplo4_lote,
    '5': exemplo5_formatos,
    '6': exemplo6_erros,
  };

  if (arg && exemplos[arg]) {
    await exemplos[arg]();
  } else {
    console.log('Uso: ts-node exemplos-uso.ts <número>');
    console.log('');
    console.log('Exemplos disponíveis:');
    console.log('  1 — Uso básico (analisa screenshot.png)');
    console.log('  2 — Agendamento automático a cada 5 minutos');
    console.log('  3 — Upload para Google Drive');
    console.log('  4 — Processamento em lote (diretório ./capturas)');
    console.log('  5 — Múltiplos formatos (TXT, Markdown, JSON)');
    console.log('  6 — Tratamento de erros avançado');
    console.log('');
    console.log('Exemplo: ts-node exemplos-uso.ts 1');
  }
}

main().catch((err) => {
  console.error(`\nErro: ${(err as Error).message}`);
  process.exit(1);
});
