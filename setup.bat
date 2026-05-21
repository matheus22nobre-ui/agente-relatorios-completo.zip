@echo off
setlocal

echo ========================================
echo  Agente de Relatorios -- Setup (Windows)
echo ========================================

REM Verificar Node.js
where node >nul 2>&1
IF ERRORLEVEL 1 (
  echo.
  echo ERRO: Node.js nao encontrado.
  echo Instale o Node.js 18+ em: https://nodejs.org
  pause
  exit /b 1
)

FOR /F "tokens=1 delims=v" %%V IN ('node -v') DO SET NODE_VER=%%V
echo Node.js: %NODE_VER%

REM Verificar npm
where npm >nul 2>&1
IF ERRORLEVEL 1 (
  echo.
  echo ERRO: npm nao encontrado.
  pause
  exit /b 1
)

FOR /F %%V IN ('npm -v') DO SET NPM_VER=%%V
echo npm: %NPM_VER%

REM Instalar dependências
echo.
echo Instalando dependencias...
npm install
IF ERRORLEVEL 1 (
  echo ERRO ao instalar dependencias.
  pause
  exit /b 1
)

REM Criar .env se não existir
IF NOT EXIST .env (
  COPY .env.example .env >nul
  echo.
  echo Arquivo .env criado a partir de .env.example
  echo IMPORTANTE: edite .env e adicione sua ANTHROPIC_API_KEY
) ELSE (
  echo .env ja existe, mantendo configuracoes atuais.
)

REM Criar pasta de saída
IF NOT EXIST relatorios (
  MKDIR relatorios
  echo Pasta relatorios\ pronta.
)

echo.
echo ========================================
echo  Setup concluido!
echo ========================================
echo.
echo Proximos passos:
echo   1. Edite o arquivo .env com um editor de texto
echo      (adicione sua ANTHROPIC_API_KEY)
echo.
echo   2. Use o agente:
echo      node agente-simples.js screenshot.png
echo.
echo   3. Veja o relatorio em:
echo      dir relatorios\
echo.
echo Documentacao completa: README.md
echo ========================================
pause
