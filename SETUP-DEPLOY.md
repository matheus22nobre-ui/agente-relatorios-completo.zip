# Setup e Deploy em Produção

## Heroku

```bash
# 1. Instalar Heroku CLI e fazer login
heroku login

# 2. Criar app
heroku create meu-agente-relatorios

# 3. Configurar variáveis de ambiente
heroku config:set ANTHROPIC_API_KEY=sk-ant-sua-chave
heroku config:set MODEL=claude-opus-4-7

# 4. Criar Procfile
echo "worker: node agente-simples.js" > Procfile

# 5. Deploy
git push heroku main
```

---

## Railway

Crie um arquivo `railway.toml` na raiz:

```toml
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "node agente-simples.js"
restartPolicyType = "ON_FAILURE"
```

Configure as variáveis de ambiente no painel do Railway:
- `ANTHROPIC_API_KEY` = sua chave
- `MODEL` = `claude-opus-4-7`
- `OUTPUT_DIR` = `/tmp/relatorios`

---

## AWS EC2

### Com systemd (recomendado)

Crie `/etc/systemd/system/agente-relatorios.service`:

```ini
[Unit]
Description=Agente de Relatórios
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/agente-relatorios
ExecStart=/usr/bin/node agente-simples.js /var/capturas/tela.png
EnvironmentFile=/home/ubuntu/agente-relatorios/.env
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable agente-relatorios
sudo systemctl start agente-relatorios
sudo journalctl -u agente-relatorios -f
```

### Com PM2

```bash
npm install -g pm2
pm2 start agente-simples.js --name agente-relatorios -- screenshot.png
pm2 save
pm2 startup
```

---

## Docker

Crie um `Dockerfile` na raiz:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN mkdir -p relatorios
CMD ["node", "agente-simples.js"]
```

```bash
# Build
docker build -t agente-relatorios .

# Run (passando o .env e montando volumes)
docker run --rm \
  --env-file .env \
  -v $(pwd)/capturas:/app/capturas \
  -v $(pwd)/relatorios:/app/relatorios \
  agente-relatorios \
  node agente-simples.js capturas/tela.png
```

### docker-compose.yml

```yaml
version: "3.8"
services:
  agente:
    build: .
    env_file: .env
    volumes:
      - ./capturas:/app/capturas
      - ./relatorios:/app/relatorios
    command: node agente-simples.js capturas/tela.png
```

```bash
docker compose up
```

---

## Agendamento com cron (Linux/Mac)

Para rodar automaticamente, por exemplo, a cada hora:

```bash
# Editar crontab
crontab -e

# Adicionar linha (analisa a cada hora):
0 * * * * cd /home/usuario/agente-relatorios && node agente-simples.js /var/capturas/tela.png >> /var/log/agente.log 2>&1
```

Ou use a versão de produção com scheduler integrado:

```bash
ts-node relatorio-agente-producao.ts
# O AgendadorRelatorios cuida do intervalo internamente
```
