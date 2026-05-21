# 10 Melhorias para o Agente de Relatórios

## Roadmap de desenvolvimento

### 1. OCR — Extração de texto das imagens

Integrar `tesseract.js` para extrair texto diretamente da imagem antes de enviar para o Claude. Isso melhora a precisão em documentos e capturas com muito texto.

```bash
npm install tesseract.js
```

Útil para: faturas, documentos escaneados, relatórios financeiros.

---

### 2. Geração de PDF

Converter o relatório `.txt` em PDF usando `pdfkit` ou renderização HTML via `puppeteer`.

```bash
npm install pdfkit
```

O PDF pode incluir a imagem original ao lado do relatório, facilitando apresentações.

---

### 3. Notificações automáticas (Slack / Teams)

Após cada análise, enviar o resumo executivo via webhook para um canal Slack ou Microsoft Teams.

```javascript
// Webhook Slack simples
await fetch(process.env.SLACK_WEBHOOK_URL, {
  method: 'POST',
  body: JSON.stringify({ text: `Novo relatório: ${resumo}` })
});
```

---

### 4. Banco de dados para histórico

Armazenar cada análise no PostgreSQL ou SQLite para manter histórico, permitir buscas e gerar tendências ao longo do tempo.

```sql
CREATE TABLE relatorios (
  id SERIAL PRIMARY KEY,
  arquivo TEXT,
  modelo TEXT,
  resumo TEXT,
  tokens_entrada INT,
  tokens_saida INT,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);
```

---

### 5. API REST com Express.js

Expor o agente como uma API HTTP para integrar em outros sistemas:

```
POST /analisar
Content-Type: multipart/form-data
Body: { imagem: <arquivo> }

Response: { relatorio: "...", tokens: { ... } }
```

Permite que qualquer sistema envie imagens e receba relatórios sem ter Node.js instalado.

---

### 6. Interface web com upload de arquivo

Criar uma página HTML simples onde o usuário arrasta ou seleciona uma imagem, o relatório aparece na tela em segundos — sem precisar usar o terminal.

Tecnologias: HTML + CSS + JavaScript puro (sem framework), Express.js no backend.

---

### 7. Modo comparação — diff entre duas imagens

Aceitar duas imagens e gerar um relatório de diferenças:

```bash
node agente-simples.js antes.png depois.png --comparar
```

Útil para: QA de UI, monitoramento de mudanças visuais, review de design.

---

### 8. Entrega por e-mail

Após gerar o relatório, enviá-lo automaticamente por e-mail usando SendGrid ou Nodemailer:

```javascript
await sgMail.send({
  to: process.env.EMAIL_DESTINATARIO,
  from: 'agente@empresa.com',
  subject: `Relatório: ${filename}`,
  text: reportContent,
  attachments: [{ content: pdfBase64, filename: 'relatorio.pdf' }]
});
```

---

### 9. Geração de gráficos a partir dos dados

Quando a análise identifica dados numéricos na imagem (tabelas, dashboards), gerar automaticamente um gráfico com `Chart.js` ou `recharts` para visualização das tendências.

---

### 10. Suporte a múltiplos idiomas

Adicionar ao `.env` a opção de idioma de saída:

```
OUTPUT_LANGUAGE=en  # Inglês
OUTPUT_LANGUAGE=es  # Espanhol
OUTPUT_LANGUAGE=pt  # Português (padrão)
```

O `SYSTEM_PROMPT` é ajustado dinamicamente para gerar o relatório no idioma configurado — sem alterar nenhum código.

---

## Estimativa de esforço

| Melhoria | Complexidade | Dependências novas |
|----------|-------------|-------------------|
| 10. Múltiplos idiomas | Baixa | Nenhuma |
| 3. Notificações Slack | Baixa | Nenhuma (fetch nativo) |
| 8. E-mail | Média | `@sendgrid/mail` |
| 5. API REST | Média | `express`, `multer` |
| 6. Interface web | Média | `express` |
| 1. OCR | Média | `tesseract.js` |
| 2. PDF | Média | `pdfkit` |
| 4. Banco de dados | Alta | `pg` ou `better-sqlite3` |
| 7. Comparação | Alta | Nenhuma |
| 9. Gráficos | Alta | `canvas`, `chart.js` |
