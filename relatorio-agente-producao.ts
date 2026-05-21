import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import Anthropic from '@anthropic-ai/sdk';

// ─── Types ───────────────────────────────────────────────────────────────────

export type OutputFormat = 'txt' | 'markdown' | 'json';

export interface ReportMetadata {
  filename: string;
  outputPath: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  timestamp: string;
  format: OutputFormat;
}

export interface AnalysisResult {
  responseText: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    cacheReadTokens: number;
  };
}

export interface LogEntry {
  level: string;
  message: string;
  timestamp: string;
  data?: object;
}

// ─── Config ──────────────────────────────────────────────────────────────────

const SUPPORTED_TYPES: Record<string, Anthropic.Base64ImageSource['media_type']> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

const DEFAULT_MODEL = 'claude-opus-4-7';
const DEFAULT_MAX_TOKENS = 2048;
const DEFAULT_OUTPUT_DIR = './relatorios';

function getConfig() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'sk-ant-sua-chave-aqui') {
    throw new Error(
      'ANTHROPIC_API_KEY não configurada.\nEdite o .env e adicione sua chave da API.\nObtenhá em: https://console.anthropic.com'
    );
  }
  return {
    apiKey,
    model: process.env.MODEL || DEFAULT_MODEL,
    maxTokens: parseInt(process.env.MAX_TOKENS || String(DEFAULT_MAX_TOKENS), 10),
    outputDir: process.env.OUTPUT_DIR || DEFAULT_OUTPUT_DIR,
  };
}

// ─── System Prompt ───────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `Você é um agente especializado em análise de imagens e geração de relatórios profissionais em português brasileiro.

Sua função é receber uma imagem e produzir um relatório estruturado e detalhado sobre o que está sendo exibido.

## Instruções de Análise

Analise a imagem com atenção cuidadosa a TODOS os elementos visuais presentes. Considere:

### Elementos de Interface
- Botões, links, menus, formulários, campos de entrada
- Barras de navegação, cabeçalhos, rodapés
- Ícones, imagens, gráficos, tabelas, listas
- Cores, tipografia, layout, estado da aplicação

### Conteúdo Textual
- Títulos, subtítulos, textos principais
- Dados numéricos, datas, valores monetários
- URLs, caminhos, códigos visíveis
- Mensagens de erro, aviso ou sucesso

### Contexto e Propósito
- Tipo de aplicação (web, desktop, mobile, dashboard, documento)
- Setor ou domínio, público-alvo provável
- Fluxo de usuário que a tela representa

### Qualidade Técnica
- Resolução e clareza
- Artefatos ou distorções
- Recorte e enquadramento

## Formato de Saída OBRIGATÓRIO

[RESUMO EXECUTIVO]
Parágrafo conciso (3-5 frases) descrevendo contexto e propósito.

[ELEMENTOS IDENTIFICADOS]
Lista detalhada com marcadores (-), agrupada por categoria.

[ANÁLISE DETALHADA]
Análise aprofundada de cada seção ou área principal.

[OBSERVAÇÕES TÉCNICAS]
Tipo de imagem, qualidade, SO/browser identificável, ambiente.

[RECOMENDAÇÕES]
3 a 5 recomendações práticas numeradas (1., 2., 3., ...).

[METADADOS]
(deixe vazio — preenchido automaticamente)

## Regras de Qualidade

- Português brasileiro formal
- Cite textos exatos da imagem quando relevante
- Não invente informações ausentes
- Mencione explicitamente o que não estiver claro
- Tom profissional e objetivo`;

// ─── Logger ──────────────────────────────────────────────────────────────────

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export class Logger {
  private logFile: string;

  constructor(logFile = './agente.log') {
    this.logFile = logFile;
  }

  log(level: LogLevel, message: string, data?: object): void {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      ...(data ? { data } : {}),
    };

    if (level !== LogLevel.DEBUG) {
      const prefix = `[${entry.timestamp}] [${level}]`;
      console.log(`${prefix} ${message}`);
    }

    fs.appendFileSync(this.logFile, JSON.stringify(entry) + '\n', 'utf8');
  }

  info(message: string, data?: object) { this.log(LogLevel.INFO, message, data); }
  warn(message: string, data?: object) { this.log(LogLevel.WARN, message, data); }
  error(message: string, data?: object) { this.log(LogLevel.ERROR, message, data); }
  debug(message: string, data?: object) { this.log(LogLevel.DEBUG, message, data); }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

export function detectMimeType(filePath: string): Anthropic.Base64ImageSource['media_type'] {
  const ext = path.extname(filePath).toLowerCase();
  const mime = SUPPORTED_TYPES[ext];
  if (!mime) {
    throw new Error(
      `Tipo de imagem não suportado: "${ext}"\nTipos suportados: ${Object.keys(SUPPORTED_TYPES).join(', ')}`
    );
  }
  return mime;
}

export function generateOutputName(imagePath: string, format: OutputFormat = 'txt', outputDir = DEFAULT_OUTPUT_DIR): string {
  const base = path.basename(imagePath, path.extname(imagePath));
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const ext = format === 'json' ? 'json' : format === 'markdown' ? 'md' : 'txt';
  return path.join(outputDir, `relatorio_${base}_${timestamp}.${ext}`);
}

export function formatAs(content: string, format: OutputFormat, metadata?: ReportMetadata): string {
  if (format === 'json') {
    return JSON.stringify(
      {
        metadata,
        report: content,
        generatedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  if (format === 'markdown') {
    return content
      .replace(/\[RESUMO EXECUTIVO\]/g, '## Resumo Executivo')
      .replace(/\[ELEMENTOS IDENTIFICADOS\]/g, '## Elementos Identificados')
      .replace(/\[ANÁLISE DETALHADA\]/g, '## Análise Detalhada')
      .replace(/\[OBSERVAÇÕES TÉCNICAS\]/g, '## Observações Técnicas')
      .replace(/\[RECOMENDAÇÕES\]/g, '## Recomendações')
      .replace(/\[METADADOS\]/g, '## Metadados')
      .replace(/={40}/g, '---');
  }

  return content;
}

// ─── Retry Logic ─────────────────────────────────────────────────────────────

export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 1000
): Promise<T> {
  let lastError: Error = new Error('Unknown error');

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err as Error;
      const isRetryable =
        err instanceof Anthropic.RateLimitError ||
        err instanceof Anthropic.InternalServerError;

      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }

      const retryAfterMs =
        err instanceof Anthropic.RateLimitError
          ? parseInt(String((err as Anthropic.RateLimitError & { headers?: Record<string, string> })?.headers?.['retry-after'] || '0'), 10) * 1000
          : 0;

      const delay = retryAfterMs || baseDelayMs * Math.pow(2, attempt);
      console.warn(`Tentativa ${attempt + 1} falhou. Aguardando ${delay}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

// ─── Core Analysis ───────────────────────────────────────────────────────────

export async function analyzeImage(
  imagePath: string,
  options: { format?: OutputFormat; logger?: Logger } = {}
): Promise<{ report: string; metadata: ReportMetadata }> {
  const config = getConfig();
  const { format = 'txt', logger = new Logger() } = options;

  if (!fs.existsSync(imagePath)) {
    throw new Error(
      `Arquivo não encontrado: "${imagePath}"\nVerifique se o caminho está correto.`
    );
  }

  const mimeType = detectMimeType(imagePath);
  const base64Data = fs.readFileSync(imagePath).toString('base64');
  const filename = path.basename(imagePath);

  logger.info(`Iniciando análise: ${filename}`, { model: config.model, format });

  const client = new Anthropic({ apiKey: config.apiKey });

  const response = await withRetry(() =>
    client.messages.create({
      model: config.model,
      max_tokens: config.maxTokens,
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
    })
  );

  const responseText = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  const outputPath = generateOutputName(imagePath, format, config.outputDir);
  const timestamp = new Date().toLocaleString('pt-BR');

  const metadata: ReportMetadata = {
    filename,
    outputPath: path.resolve(outputPath),
    model: config.model,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    cacheReadTokens: (response.usage as { cache_read_input_tokens?: number }).cache_read_input_tokens || 0,
    timestamp,
    format,
  };

  const metadataSection = [
    '',
    '[METADADOS]',
    `- Arquivo analisado: ${filename}`,
    `- Data e hora: ${timestamp}`,
    `- Modelo utilizado: ${config.model}`,
    `- Tokens de entrada: ${metadata.inputTokens}`,
    `- Tokens de saída: ${metadata.outputTokens}`,
    `- Tokens lidos do cache: ${metadata.cacheReadTokens}`,
    `- Formato de saída: ${format}`,
    `- Relatório salvo em: ${metadata.outputPath}`,
  ].join('\n');

  let body = responseText.trim();
  if (body.includes('[METADADOS]')) {
    body = body.replace(/\[METADADOS\][^\[]*/, metadataSection);
  } else {
    body += metadataSection;
  }

  const header = [
    '========================================',
    'RELATÓRIO DE ANÁLISE DE IMAGEM',
    '========================================',
    `Arquivo:  ${filename}`,
    `Data:     ${timestamp}`,
    `Modelo:   ${config.model}`,
    `Formato:  ${format}`,
    '========================================',
    '',
  ].join('\n');

  const footer = [
    '',
    '========================================',
    'FIM DO RELATÓRIO',
    '========================================',
    `Tokens: ${metadata.inputTokens} entrada | ${metadata.outputTokens} saída | ${metadata.cacheReadTokens} cache`,
    '========================================',
  ].join('\n');

  const rawReport = header + body + footer;
  const report = formatAs(rawReport, format, metadata);

  logger.info(`Análise concluída`, {
    tokens: metadata.inputTokens + metadata.outputTokens,
    cacheHit: metadata.cacheReadTokens > 0,
  });

  return { report, metadata };
}

export async function saveReport(content: string, outputPath: string): Promise<void> {
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, content, 'utf8');
}

// ─── Batch Processing ────────────────────────────────────────────────────────

export async function analyzeDirectory(
  dirPath: string,
  options: { format?: OutputFormat; logger?: Logger } = {}
): Promise<void> {
  const { logger = new Logger() } = options;

  if (!fs.existsSync(dirPath)) {
    throw new Error(`Diretório não encontrado: "${dirPath}"`);
  }

  const supportedExts = Object.keys(SUPPORTED_TYPES);
  const files = fs
    .readdirSync(dirPath)
    .filter((f) => supportedExts.includes(path.extname(f).toLowerCase()))
    .map((f) => path.join(dirPath, f));

  if (files.length === 0) {
    logger.warn(`Nenhuma imagem encontrada em: ${dirPath}`);
    return;
  }

  logger.info(`Processando ${files.length} imagens em: ${dirPath}`);

  for (const file of files) {
    try {
      const { report, metadata } = await analyzeImage(file, options);
      await saveReport(report, metadata.outputPath);
      logger.info(`Processado: ${path.basename(file)} → ${metadata.outputPath}`);
    } catch (err) {
      logger.error(`Falha ao processar: ${path.basename(file)}`, {
        error: (err as Error).message,
      });
    }
  }

  logger.info(`Processamento em lote concluído.`);
}

// ─── Scheduler ───────────────────────────────────────────────────────────────

export class AgendadorRelatorios {
  private timer: ReturnType<typeof setInterval> | null = null;
  private logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  start(imagePath: string, intervalMs: number, options: { format?: OutputFormat } = {}): void {
    if (this.timer) {
      this.logger.warn('Agendador já está em execução. Pare antes de iniciar novamente.');
      return;
    }

    this.logger.info(`Agendador iniciado: ${path.basename(imagePath)} a cada ${intervalMs / 1000}s`);

    const run = async () => {
      try {
        const { report, metadata } = await analyzeImage(imagePath, {
          ...options,
          logger: this.logger,
        });
        await saveReport(report, metadata.outputPath);
        this.logger.info(`Relatório agendado gerado: ${metadata.outputPath}`);
      } catch (err) {
        this.logger.error('Falha na execução agendada', { error: (err as Error).message });
      }
    };

    run();
    this.timer = setInterval(run, intervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.logger.info('Agendador parado.');
    }
  }
}

// ─── Google Drive Uploader ───────────────────────────────────────────────────

export class GoogleDriveUploader {
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  async upload(filePath: string, mimeType = 'text/plain'): Promise<string> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Arquivo não encontrado para upload: "${filePath}"`);
    }

    const filename = path.basename(filePath);
    const fileContent = fs.readFileSync(filePath);
    const boundary = '-------agente_relatorios_boundary';
    const delimiter = `\r\n--${boundary}\r\n`;
    const close = `\r\n--${boundary}--`;

    const metadata = JSON.stringify({ name: filename, mimeType });
    const body = [
      delimiter,
      `Content-Type: application/json; charset=UTF-8\r\n\r\n`,
      metadata,
      delimiter,
      `Content-Type: ${mimeType}\r\n`,
      `Content-Transfer-Encoding: base64\r\n\r\n`,
      fileContent.toString('base64'),
      close,
    ].join('');

    const response = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': `multipart/related; boundary="${boundary}"`,
        },
        body,
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Falha no upload para Google Drive (${response.status}): ${text}`);
    }

    const result = await response.json() as { id: string };
    return result.id;
  }
}

// ─── CLI Entry ───────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log('Uso: ts-node relatorio-agente-producao.ts <imagem> [formato] [saida]');
    console.log('');
    console.log('Formatos: txt (padrão), markdown, json');
    console.log('');
    console.log('Exemplos:');
    console.log('  ts-node relatorio-agente-producao.ts screenshot.png');
    console.log('  ts-node relatorio-agente-producao.ts foto.jpg markdown');
    console.log('  ts-node relatorio-agente-producao.ts tela.png json relatorio.json');
    process.exit(0);
  }

  const imagePath = args[0];
  const format: OutputFormat = (args[1] as OutputFormat) || 'txt';
  const customOutput = args[2];
  const logger = new Logger();

  const { report, metadata } = await analyzeImage(imagePath, { format, logger });
  const outputPath = customOutput || metadata.outputPath;

  await saveReport(report, outputPath);

  console.log(`\nRelatório salvo em: ${path.resolve(outputPath)}`);
  console.log(`Tokens: ${metadata.inputTokens} entrada | ${metadata.outputTokens} saída | ${metadata.cacheReadTokens} cache`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`\nErro: ${(err as Error).message}`);
    process.exit(1);
  });
}
