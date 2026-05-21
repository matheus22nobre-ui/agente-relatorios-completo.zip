# Agente de Relatórios

Agente AI que analisa screenshots e gera relatórios estruturados em português, usando a API Claude da Anthropic.

## Pré-requisitos

- **Node.js 18+** — [nodejs.org](https://nodejs.org)
- **Chave da API Anthropic** — [console.anthropic.com](https://console.anthropic.com)

## Instalação

```bash
# 1. Instalar dependências
npm install

# 2. Configurar chave da API
cp .env.example .env
# Edite .env e adicione sua ANTHROPIC_API_KEY

# Ou use o setup automático:
bash setup.sh        # Linux/Mac
setup.bat            # Windows
```

## Uso

### Básico

```bash
node agente-simples.js screenshot.png
```

O relatório é salvo automaticamente em `relatorios/relatorio_screenshot_YYYY-MM-DD.txt`.

### Com caminho de saída personalizado

```bash
node agente-simples.js foto.jpg meu-relatorio.txt
```

### Usando scripts npm

```bash
npm run analise -- screenshot.png
npm test
```

### Versão TypeScript (produção)

```bash
ts-node relatorio-agente-producao.ts screenshot.png
ts-node relatorio-agente-producao.ts foto.jpg markdown
ts-node relatorio-agente-producao.ts tela.png json relatorio.json
```

## Configuração (.env)

| Variável | Padrão | Descrição |
|---|---|---|
| `ANTHROPIC_API_KEY` | (obrigatório) | Chave da API Anthropic |
| `MODEL` | `claude-opus-4-7` | Modelo a usar |
| `MAX_TOKENS` | `2048` | Máximo de tokens na resposta |
| `OUTPUT_DIR` | `./relatorios` | Pasta para salvar relatórios |

## Estrutura do Relatório

Cada relatório contém 6 seções:

1. **RESUMO EXECUTIVO** — visão geral em 3-5 frases
2. **ELEMENTOS IDENTIFICADOS** — lista de elementos visuais
3. **ANÁLISE DETALHADA** — análise de cada área
4. **OBSERVAÇÕES TÉCNICAS** — tipo, resolução, SO/browser
5. **RECOMENDAÇÕES** — 3-5 sugestões práticas
6. **METADADOS** — timestamp, modelo, tokens usados

## Solução de Problemas

### "ANTHROPIC_API_KEY não configurada"
Crie o arquivo `.env` (copie de `.env.example`) e adicione sua chave.

### "Arquivo não encontrado"
Verifique se o caminho da imagem está correto. Use caminho absoluto se necessário:
```bash
node agente-simples.js /caminho/completo/screenshot.png
```

### "Tipo de imagem não suportado"
Formatos suportados: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`

### "Limite de requisições atingido" (429)
Aguarde alguns segundos. A versão de produção (`relatorio-agente-producao.ts`) inclui retry automático.

### Erro de autenticação (401)
Sua chave da API é inválida ou expirou. Gere uma nova em [console.anthropic.com](https://console.anthropic.com).

### "Cannot find module '@anthropic-ai/sdk'"
Execute `npm install` para instalar as dependências.

## Personalização

### Alterar o prompt de análise

Edite a constante `SYSTEM_PROMPT` em `agente-simples.js`. O prompt deve ter pelo menos 1024 tokens para ativar o cache.

### Alterar o modelo

No `.env`:
```
MODEL=claude-opus-4-7
```

### Alterar o diretório de saída

No `.env`:
```
OUTPUT_DIR=./meus-relatorios
```

### Alterar o formato

Use a versão TypeScript:
```bash
ts-node relatorio-agente-producao.ts foto.png markdown
ts-node relatorio-agente-producao.ts foto.png json
```

## Custo estimado

Cada análise típica usa aproximadamente:
- ~1500 tokens de entrada (sistema + imagem pequena)
- ~500 tokens de saída

Com `claude-opus-4-7` e cache ativo após a primeira chamada, o custo cai significativamente nas chamadas subsequentes. Consulte os preços atuais em [anthropic.com/pricing](https://www.anthropic.com/pricing).

## Testes

```bash
npm test
# ou
node teste.js
```

6 testes unitários, sem necessidade de chave de API real.

## Arquivos

| Arquivo | Descrição |
|---|---|
| `agente-simples.js` | CLI principal (JavaScript) |
| `relatorio-agente-producao.ts` | Versão TypeScript completa |
| `teste.js` | Testes unitários |
| `exemplos-uso.ts` | 6 exemplos práticos |
| `package.json` | Dependências npm |
| `tsconfig.json` | Configuração TypeScript |
| `.env.example` | Template de configuração |
| `setup.sh` | Setup Linux/Mac |
| `setup.bat` | Setup Windows |
