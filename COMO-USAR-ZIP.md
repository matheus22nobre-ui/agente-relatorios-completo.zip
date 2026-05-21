# Como Usar o ZIP

## Passo 1 — Descompactar

**Windows:**
- Clique com botão direito no arquivo `.zip`
- Selecione "Extrair tudo..." ou "Extract All..."
- Escolha onde salvar (ex: `C:\agente-relatorios`)
- Clique em Extrair

**Mac:**
- Duplo clique no arquivo `.zip`
- A pasta será criada automaticamente

**Linux:**
```bash
unzip agente-relatorios-completo.zip -d agente-relatorios
```

---

## Passo 2 — Abrir o terminal na pasta

**Windows:**
- Abra a pasta extraída no Explorer
- Clique na barra de endereço, digite `cmd` e pressione Enter

**Mac:**
- Abra o Terminal
- Digite: `cd ~/Downloads/agente-relatorios`

**Linux:**
```bash
cd agente-relatorios
```

---

## Passo 3 — Rodar o setup

**Windows:**
- Duplo clique em `setup.bat`

**Mac/Linux:**
```bash
bash setup.sh
```

O setup irá:
1. Verificar se Node.js está instalado
2. Instalar as dependências (`npm install`)
3. Criar o arquivo `.env` a partir do `.env.example`
4. Criar a pasta `relatorios/`

---

## Passo 4 — Configurar a chave da API

Abra o arquivo `.env` com qualquer editor de texto:

**Windows:** Clique direito → Abrir com → Bloco de Notas

**Mac/Linux:**
```bash
nano .env
```

Altere a linha:
```
ANTHROPIC_API_KEY=sk-ant-sua-chave-aqui
```

Para sua chave real (obtenha em [console.anthropic.com](https://console.anthropic.com)):
```
ANTHROPIC_API_KEY=sk-ant-api-xxxxxxxxxxxxxxxxxxxxxxxx
```

Salve o arquivo.

---

## Passo 5 — Usar o agente

```bash
node agente-simples.js caminho/para/screenshot.png
```

O relatório aparece em `relatorios/`.

---

## Problemas comuns

**"node não é reconhecido como comando"**
Instale Node.js em [nodejs.org](https://nodejs.org) e reinicie o terminal.

**"Cannot find module 'dotenv'"**
Execute `npm install` novamente.

**"ANTHROPIC_API_KEY não configurada"**
Edite o arquivo `.env` e adicione sua chave real (não o valor de exemplo).
