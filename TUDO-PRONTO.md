# Tudo Pronto

## O que você recebeu

| Arquivo | O que é |
|---------|---------|
| `agente-simples.js` | O agente principal — rode direto com Node.js |
| `relatorio-agente-producao.ts` | Versão avançada com scheduler, Google Drive, formatos múltiplos |
| `teste.js` | 6 testes para validar que tudo funciona |
| `exemplos-uso.ts` | 6 exemplos práticos comentados |
| `package.json` | Dependências npm |
| `tsconfig.json` | Config TypeScript |
| `.env.example` | Template de configuração |
| `setup.sh` / `setup.bat` | Setup automático (Linux/Mac / Windows) |
| `README.md` | Documentação completa |

## Como começar agora

```bash
# 1. Setup (só uma vez)
bash setup.sh

# 2. Edite .env e coloque sua chave
ANTHROPIC_API_KEY=sk-ant-sua-chave-real

# 3. Analise uma imagem
node agente-simples.js screenshot.png
```

## Cronograma típico

| Tempo | Ação |
|-------|------|
| 0 min | Descompactar o ZIP |
| 1 min | Rodar `bash setup.sh` |
| 2 min | Adicionar chave da API no `.env` |
| 3 min | Rodar o primeiro relatório |
| 5 min | Ler o relatório gerado |

## Suporte

Dúvidas técnicas: leia `README.md` (seção Solução de Problemas).
