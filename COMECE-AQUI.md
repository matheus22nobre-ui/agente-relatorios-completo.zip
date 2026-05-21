# Comece Aqui

## O que você tem

Um agente AI que analisa screenshots e gera relatórios detalhados em português. Tudo local, sem servidor, sem banco de dados — só Node.js e sua chave de API.

## 3 passos para começar

**Passo 1 — Instalar dependências**
```bash
bash setup.sh        # Linux/Mac
setup.bat            # Windows (duplo clique)
```

**Passo 2 — Adicionar sua chave da API**
```bash
# Abra o arquivo .env e edite a linha:
ANTHROPIC_API_KEY=sk-ant-sua-chave-real-aqui

# Obtenha sua chave em: https://console.anthropic.com
```

**Passo 3 — Analisar uma imagem**
```bash
node agente-simples.js screenshot.png
```

Pronto! O relatório é salvo em `relatorios/relatorio_screenshot_YYYY-MM-DD.txt`.

---

## Exemplo de saída

```
========================================
RELATÓRIO DE ANÁLISE DE IMAGEM
========================================
Arquivo:  screenshot.png
Data:     21/05/2026 14:35:22
Modelo:   claude-opus-4-7
========================================

[RESUMO EXECUTIVO]
A imagem exibe um painel administrativo de sistema de gestão...

[ELEMENTOS IDENTIFICADOS]
- Menu lateral com 6 itens de navegação
- Tabela de dados com 12 registros
- Botões de ação: Novo, Editar, Excluir
- Barra de pesquisa no topo
- Indicador de status: "Online"

[ANÁLISE DETALHADA]
O painel apresenta uma interface típica de sistema CRM...

[OBSERVAÇÕES TÉCNICAS]
- Tipo: aplicação web (browser Chrome)
- Resolução estimada: 1920x1080
- Ambiente: produção (URL com domínio real visível)

[RECOMENDAÇÕES]
1. Adicionar paginação na tabela (mais de 100 registros)
2. Melhorar contraste do texto secundário (acessibilidade)
3. Incluir atalhos de teclado nos botões principais

[METADADOS]
- Arquivo analisado: screenshot.png
- Data e hora: 21/05/2026 14:35:22
- Modelo utilizado: claude-opus-4-7
- Tokens de entrada: 1847
- Tokens de saída: 612
- Tokens lidos do cache: 1502

========================================
FIM DO RELATÓRIO
========================================
```

---

## Dúvidas rápidas

**Preciso saber programar?** Não. Só rodar os comandos acima.

**Funciona offline?** Não. Precisa de internet para chamar a API do Claude.

**Quanto custa?** Só o uso da API Anthropic (pague por token usado). Ver [anthropic.com/pricing](https://www.anthropic.com/pricing).

**Formatos de imagem suportados?** PNG, JPG, JPEG, GIF, WEBP.

**Documentação completa?** Leia `README.md`.
