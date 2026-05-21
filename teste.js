'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

// Load helpers exported by the agent (without running main)
const {
  detectMimeType,
  generateOutputName,
  formatReport,
} = require('./agente-simples');

// ─── Test Infrastructure ─────────────────────────────────────────────────────

let passed = 0;
let failed = 0;

async function runTest(name, fn) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

// ─── Test 1: MIME type detection ─────────────────────────────────────────────

async function test1_mimeTypes() {
  assert.strictEqual(detectMimeType('foto.png'), 'image/png');
  assert.strictEqual(detectMimeType('foto.jpg'), 'image/jpeg');
  assert.strictEqual(detectMimeType('foto.jpeg'), 'image/jpeg');
  assert.strictEqual(detectMimeType('foto.webp'), 'image/webp');
  assert.strictEqual(detectMimeType('foto.gif'), 'image/gif');
  assert.strictEqual(detectMimeType('FOTO.PNG'), 'image/png');

  let threw = false;
  try {
    detectMimeType('documento.pdf');
  } catch {
    threw = true;
  }
  assert.ok(threw, 'Deve lançar erro para tipo não suportado');
}

// ─── Test 2: Output filename generation ──────────────────────────────────────

async function test2_generateOutputName() {
  const result = generateOutputName('minha-tela.png');

  // deve conter o basename sem extensão
  assert.ok(result.includes('minha-tela'), `Nome deve conter "minha-tela", recebeu: ${result}`);
  // deve ter extensão .txt
  assert.ok(result.endsWith('.txt'), `Nome deve terminar com .txt, recebeu: ${result}`);
  // deve estar na pasta relatorios por padrão
  assert.ok(result.startsWith(path.join('./relatorios')), `Nome deve estar em ./relatorios, recebeu: ${result}`);
  // deve conter um timestamp (formato ISO simplificado com traços)
  assert.match(result, /\d{4}-\d{2}-\d{2}/, 'Nome deve conter data no formato YYYY-MM-DD');
}

// ─── Test 3: Report formatting ───────────────────────────────────────────────

async function test3_formatReport() {
  const mockResponse = `[RESUMO EXECUTIVO]
Esta é uma captura de tela de um painel administrativo.

[ELEMENTOS IDENTIFICADOS]
- Botão de login
- Campo de usuário

[ANÁLISE DETALHADA]
O painel exibe informações críticas.

[OBSERVAÇÕES TÉCNICAS]
Resolução: 1920x1080, aplicação web.

[RECOMENDAÇÕES]
1. Melhorar contraste de cores
2. Adicionar tooltips

[METADADOS]
`;

  const metadata = {
    filename: 'screenshot.png',
    outputPath: '/tmp/relatorio.txt',
    model: 'claude-opus-4-7',
    inputTokens: 100,
    outputTokens: 200,
    cacheReadTokens: 50,
    timestamp: '21/05/2026 14:00:00',
  };

  const result = formatReport(mockResponse, metadata);

  // Header present
  assert.ok(result.includes('RELATÓRIO DE ANÁLISE DE IMAGEM'), 'Deve conter cabeçalho');
  // All sections present
  assert.ok(result.includes('[RESUMO EXECUTIVO]'), 'Deve conter seção RESUMO EXECUTIVO');
  assert.ok(result.includes('[ELEMENTOS IDENTIFICADOS]'), 'Deve conter seção ELEMENTOS IDENTIFICADOS');
  assert.ok(result.includes('[ANÁLISE DETALHADA]'), 'Deve conter seção ANÁLISE DETALHADA');
  assert.ok(result.includes('[OBSERVAÇÕES TÉCNICAS]'), 'Deve conter seção OBSERVAÇÕES TÉCNICAS');
  assert.ok(result.includes('[RECOMENDAÇÕES]'), 'Deve conter seção RECOMENDAÇÕES');
  // Metadata filled in
  assert.ok(result.includes('claude-opus-4-7'), 'Deve conter nome do modelo');
  assert.ok(result.includes('screenshot.png'), 'Deve conter nome do arquivo');
  // Footer present
  assert.ok(result.includes('FIM DO RELATÓRIO'), 'Deve conter rodapé');
  // Token counts in footer
  assert.ok(result.includes('100'), 'Deve conter tokens de entrada');
  assert.ok(result.includes('200'), 'Deve conter tokens de saída');
  assert.ok(result.includes('50'), 'Deve conter tokens de cache');
}

// ─── Test 4: Error — missing file ────────────────────────────────────────────

async function test4_missingFile() {
  // analyzeImage is async and requires API; test the file-check logic directly
  // by calling with a non-existent path and observing the thrown error
  const { analyzeImage } = require('./agente-simples');

  // Temporarily set a dummy API key so we get past that check
  const originalKey = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = 'sk-ant-test-key-that-is-valid-enough';

  let errorMessage = '';
  try {
    await analyzeImage('/caminho/inexistente/foto.png');
  } catch (err) {
    errorMessage = err.message;
  } finally {
    process.env.ANTHROPIC_API_KEY = originalKey;
  }

  assert.ok(
    errorMessage.includes('não encontrado') || errorMessage.includes('not found') || errorMessage.includes('ENOENT'),
    `Erro deve mencionar arquivo não encontrado, recebeu: "${errorMessage}"`
  );
}

// ─── Test 5: Error — missing API key ─────────────────────────────────────────

async function test5_missingApiKey() {
  const { analyzeImage } = require('./agente-simples');

  const originalKey = process.env.ANTHROPIC_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;

  let errorMessage = '';
  try {
    await analyzeImage('qualquer-foto.png');
  } catch (err) {
    errorMessage = err.message;
  } finally {
    process.env.ANTHROPIC_API_KEY = originalKey;
  }

  assert.ok(
    errorMessage.includes('ANTHROPIC_API_KEY') || errorMessage.includes('API') || errorMessage.includes('chave'),
    `Erro deve mencionar a chave da API, recebeu: "${errorMessage}"`
  );
}

// ─── Test 6: End-to-end pipeline (mocked SDK) ────────────────────────────────

async function test6_endToEnd() {
  const Anthropic = require('@anthropic-ai/sdk');

  const FIXTURE_RESPONSE = `[RESUMO EXECUTIVO]
Esta é uma tela de teste com todos os elementos obrigatórios.

[ELEMENTOS IDENTIFICADOS]
- Botão principal
- Formulário de entrada

[ANÁLISE DETALHADA]
A tela exibe um formulário simples.

[OBSERVAÇÕES TÉCNICAS]
Aplicação web, resolução padrão.

[RECOMENDAÇÕES]
1. Melhorar acessibilidade
2. Adicionar validação

[METADADOS]
`;

  // Create a real temp PNG (1x1 pixel, minimal valid PNG)
  const MINIMAL_PNG = Buffer.from(
    '89504e470d0a1a0a0000000d49484452000000010000000108020000009001' +
    '2e00000000c49444154789c6260000000000200017355fb300000000049454e44ae426082',
    'hex'
  );
  const tmpImage = path.join('/tmp', `test_${Date.now()}.png`);
  const tmpOutput = path.join('/tmp', `relatorio_test_${Date.now()}.txt`);
  fs.writeFileSync(tmpImage, MINIMAL_PNG);

  // Mock the Anthropic SDK
  const OriginalMessages = Anthropic.default.prototype.messages;
  const mockCreate = async () => ({
    content: [{ type: 'text', text: FIXTURE_RESPONSE }],
    usage: { input_tokens: 100, output_tokens: 50, cache_read_input_tokens: 10 },
  });

  // Patch at the class level
  const originalCreate = Anthropic.default.prototype.messages?.create;
  Object.defineProperty(Anthropic.default.prototype, 'messages', {
    get() {
      return { create: mockCreate };
    },
    configurable: true,
  });

  const originalKey = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = 'sk-ant-mock-key-for-testing';

  try {
    const { analyzeImage, saveReport, formatReport } = require('./agente-simples');
    const { responseText, usage } = await analyzeImage(tmpImage);

    const timestamp = new Date().toLocaleString('pt-BR');
    const report = formatReport(responseText, {
      filename: path.basename(tmpImage),
      outputPath: tmpOutput,
      model: 'claude-opus-4-7',
      inputTokens: usage.inputTokens,
      outputTokens: usage.outputTokens,
      cacheReadTokens: usage.cacheReadTokens,
      timestamp,
    });

    saveReport(report, tmpOutput);

    assert.ok(fs.existsSync(tmpOutput), 'Arquivo de relatório deve ser criado');

    const content = fs.readFileSync(tmpOutput, 'utf8');
    assert.ok(content.includes('[RESUMO EXECUTIVO]'), 'Relatório deve conter RESUMO EXECUTIVO');
    assert.ok(content.includes('[ELEMENTOS IDENTIFICADOS]'), 'Relatório deve conter ELEMENTOS IDENTIFICADOS');
    assert.ok(content.includes('[ANÁLISE DETALHADA]'), 'Relatório deve conter ANÁLISE DETALHADA');
    assert.ok(content.includes('[OBSERVAÇÕES TÉCNICAS]'), 'Relatório deve conter OBSERVAÇÕES TÉCNICAS');
    assert.ok(content.includes('[RECOMENDAÇÕES]'), 'Relatório deve conter RECOMENDAÇÕES');
    assert.ok(content.includes('FIM DO RELATÓRIO'), 'Relatório deve conter rodapé');
  } finally {
    // Restore
    Object.defineProperty(Anthropic.default.prototype, 'messages', {
      get() { return OriginalMessages; },
      configurable: true,
    });
    process.env.ANTHROPIC_API_KEY = originalKey;

    // Cleanup temp files
    if (fs.existsSync(tmpImage)) fs.unlinkSync(tmpImage);
    if (fs.existsSync(tmpOutput)) fs.unlinkSync(tmpOutput);
  }
}

// ─── Run All Tests ────────────────────────────────────────────────────────────

async function main() {
  console.log('\nExecutando testes do Agente de Relatórios...\n');

  await runTest('Detecção de tipo MIME (png/jpg/jpeg/webp/gif)', test1_mimeTypes);
  await runTest('Geração de nome de arquivo de saída', test2_generateOutputName);
  await runTest('Formatação de relatório com todas as seções', test3_formatReport);
  await runTest('Erro: arquivo de imagem não encontrado', test4_missingFile);
  await runTest('Erro: ANTHROPIC_API_KEY ausente', test5_missingApiKey);
  await runTest('Pipeline completo (SDK mockado)', test6_endToEnd);

  console.log(`\nResultado: ${passed}/${passed + failed} testes passaram`);

  if (failed > 0) {
    console.error(`${failed} teste(s) falharam.`);
    process.exit(1);
  } else {
    console.log('Todos os testes passaram!');
  }
}

main().catch((err) => {
  console.error('Erro fatal nos testes:', err.message);
  process.exit(1);
});
