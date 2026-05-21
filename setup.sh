#!/bin/bash
set -e

echo "========================================"
echo " Agente de Relatórios — Setup"
echo "========================================"

# Verificar Node.js
if ! command -v node &> /dev/null; then
  echo ""
  echo "ERRO: Node.js não encontrado."
  echo "Instale o Node.js 18+ em: https://nodejs.org"
  exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo ""
  echo "AVISO: Node.js $NODE_VERSION detectado. Recomendado: Node.js 18+."
fi

echo "Node.js: $(node -v)"

# Verificar npm
if ! command -v npm &> /dev/null; then
  echo ""
  echo "ERRO: npm não encontrado."
  exit 1
fi

echo "npm: $(npm -v)"

# Instalar dependências
echo ""
echo "Instalando dependências..."
npm install

# Criar .env se não existir
if [ ! -f .env ]; then
  cp .env.example .env
  echo ""
  echo "Arquivo .env criado a partir de .env.example"
  echo "IMPORTANTE: edite .env e adicione sua ANTHROPIC_API_KEY"
else
  echo ".env já existe, mantendo configurações atuais."
fi

# Criar diretório de saída
mkdir -p relatorios
echo "Pasta relatorios/ pronta."

echo ""
echo "========================================"
echo " Setup concluído!"
echo "========================================"
echo ""
echo "Próximos passos:"
echo "  1. Edite o arquivo .env:"
echo "     nano .env"
echo "     (adicione sua ANTHROPIC_API_KEY)"
echo ""
echo "  2. Use o agente:"
echo "     node agente-simples.js screenshot.png"
echo ""
echo "  3. Veja o relatório em:"
echo "     cat relatorios/relatorio_*.txt"
echo ""
echo "Documentação completa: README.md"
echo "========================================"
