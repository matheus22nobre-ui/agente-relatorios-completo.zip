# Tutorial Visual — Passo a Passo

## Pré-requisito: Node.js instalado

Verifique com:
```
$ node -v
v20.11.0
```

Se aparecer "comando não encontrado", instale em [nodejs.org](https://nodejs.org).

---

## Etapa 1 — Clonar ou descompactar

```
$ ls
agente-relatorios-completo.zip

$ unzip agente-relatorios-completo.zip -d agente-relatorios
Archive:  agente-relatorios-completo.zip
  inflating: agente-relatorios/agente-simples.js
  inflating: agente-relatorios/package.json
  ...

$ cd agente-relatorios
```

---

## Etapa 2 — Rodar o setup

```
$ bash setup.sh
========================================
 Agente de Relatórios — Setup
========================================
Node.js: v20.11.0
npm: 10.2.4

Instalando dependências...

added 47 packages in 8s

Arquivo .env criado a partir de .env.example
IMPORTANTE: edite .env e adicione sua ANTHROPIC_API_KEY
Pasta relatorios/ pronta.

========================================
 Setup concluído!
========================================
```

---

## Etapa 3 — Configurar a chave da API

```
$ cat .env
ANTHROPIC_API_KEY=sk-ant-sua-chave-aqui
MODEL=claude-opus-4-7
MAX_TOKENS=2048
OUTPUT_DIR=./relatorios

$ nano .env
# Altere sk-ant-sua-chave-aqui para sua chave real
# Salve com Ctrl+O, feche com Ctrl+X
```

---

## Etapa 4 — Analisar uma imagem

```
$ node agente-simples.js screenshot.png

Analisando: screenshot.png
Modelo: claude-opus-4-7
Aguarde...

Relatório salvo em: /home/usuario/agente-relatorios/relatorios/relatorio_screenshot_2026-05-21T14-35-22.txt
Tokens: 1847 entrada | 612 saída | 1502 do cache
```

---

## Etapa 5 — Ver o relatório

```
$ cat relatorios/relatorio_screenshot_2026-05-21T14-35-22.txt

========================================
RELATÓRIO DE ANÁLISE DE IMAGEM
========================================
Arquivo:  screenshot.png
Data:     21/05/2026 14:35:22
Modelo:   claude-opus-4-7
========================================

[RESUMO EXECUTIVO]
A imagem exibe um painel administrativo...

[ELEMENTOS IDENTIFICADOS]
- Menu lateral com navegação principal
...
```

---

## Etapa 6 — Rodar os testes (opcional)

```
$ node teste.js

Executando testes do Agente de Relatórios...

  ✓ Detecção de tipo MIME (png/jpg/jpeg/webp/gif)
  ✓ Geração de nome de arquivo de saída
  ✓ Formatação de relatório com todas as seções
  ✓ Erro: arquivo de imagem não encontrado
  ✓ Erro: ANTHROPIC_API_KEY ausente
  ✓ Pipeline completo (SDK mockado)

Resultado: 6/6 testes passaram
Todos os testes passaram!
```

---

## Resolução de erros comuns

**Erro: "ANTHROPIC_API_KEY não configurada"**
```
$ cat .env | grep ANTHROPIC
ANTHROPIC_API_KEY=sk-ant-sua-chave-real-aqui   # ← verifique se está preenchida
```

**Erro: "Arquivo não encontrado"**
```
$ ls *.png
screenshot.png   # ← confirme que o arquivo existe

$ node agente-simples.js ./screenshot.png   # use o caminho correto
```

**Erro: "Cannot find module"**
```
$ npm install   # instala as dependências novamente
```

**Erro: "Limite de requisições"**
Aguarde 10-30 segundos e tente novamente.
