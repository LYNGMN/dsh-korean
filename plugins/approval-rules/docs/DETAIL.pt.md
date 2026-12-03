# Regras de aprovação

Reduz confirmações repetidas antes da execução de ferramentas no DSH, mantendo comandos já aprovados liberados e deixando consultas somente leitura passarem sem perguntar. Opera apenas nos hooks locais do DSH e em um arquivo local de regras, sem conta ou chave de API.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Regras de aprovação** na página de plug-ins do DSH.
2. Consultas somente leitura (`git status`, `git diff`, `gh pr view`, `gh api` GET etc.) passam automaticamente sem perguntar.
3. Quando surgir um cartão de aprovação `bash`, confira o prefixo exibido acima do botão e clique em **Sempre permitir** para liberar a chamada e salvar a regra.
4. Gerencie regras a qualquer momento com `/allow` (exibido no menu `/` como **Regras de aprovação**).
5. Se preferir, altere o modo de acesso para **Vibe Coding** (`/permission vibe-coding`) ou **Perguntar apenas riscos** (`/permission ask-risky`).

Comandos comuns:

- `/allow` — Ver regras salvas e até 10 chamadas recentes
- `/allow last` — Salvar o último comando aprovado para todas as pastas
- `/allow last here` — Limitar o último comando aprovado à sua pasta
- `/allow add npm test` — Adicionar regra manualmente
- `/allow remove 1` — Remover a regra 1
- `/allow off` / `/allow on` — Pausar ou retomar regras e o conjunto somente leitura

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Conjunto somente leitura | Libera sem perguntar consultas `git`, comandos `gh` de leitura, `gh api` GET e `curl` GET HTTPS para `curlHosts` (padrão `api.github.com`). | `readOnlyPreset: true` |
| Regras persistentes | Salva prefixos de comando via **Sempre permitir** ou `/allow last` / `/allow add`. | Botão **Sempre permitir**, `/allow` |
| Modo Vibe Coding | Executa direto edições no projeto, instalações, limpeza segura de caches (`dist`, `.next`, `build`, `coverage`, `node_modules/.cache` etc.), `chmod +x`/`755` relativo, heredoc relativo e MCPs de leitura; pergunta apenas em edições externas, comandos de risco, segredos ou MCPs de escrita. | **Vibe Coding** (`/permission vibe-coding`) |
| Modo Perguntar apenas riscos | Acesso total sem revisão automática por modelo; pergunta só na lista sensível e em MCPs protegidos. | **Perguntar apenas riscos** (`/permission ask-risky`) |
| Pastas de skills | Concede escrita em `~/.gstack`, `~/.impeccable`, `~/.agents`, `~/.dsh/skills` e alvos `/skills/` vinculados, e leitura em pastas de plug-ins/skills. | `skillFolders`, `skillReadPreset` |
| Proteção MCP | Libera servidores MCP instalados (`allowInstalledMcp`) e `trustedMcpServers`; protege não listados conforme `guardMcpTools`. | `guardMcpTools`, `allowInstalledMcp` |
| Avisos localizados | Traduz recusas da revisão automática e pedidos de elevação para os 9 idiomas do DSH. | Automático |

Grava apenas regras e estado de pausa em `~/.dsh/dsh-approval-rules/rules.json`. Nunca libera automaticamente a lista de risco (salvo `allowDangerRules: true`) nem rejeita chamadas por conta própria.

## Limitações

- **Quantidade e tamanho**: Até 8 palavras de prefixo por regra (120 caracteres por palavra). Guarda até 300 chamadas pendentes (`MAX_CALLS`) e exibe até 10 recentes (`MAX_RECENT`) em `/allow`.
- **Limites de chamadas**: Não se aplica. Sem serviços externos; cache de pastas de skills de 15 s e de servidores MCP de 10 s.
- **Login e permissões**: Sem conta ou chave. Arquivo salvo apenas para o proprietário (pasta `0700`, arquivo `0600`). Não funciona em perfis `headless`.
- **Atualidade dos dados**: Alterações via `/allow` valem na hora; pastas de skills e servidores MCP atualizam a cada 15 s e 10 s.
- **Recursos indisponíveis**: Sintaxe não divisível (`$(...)`, crases, redirecionamentos `>`, `&`, `<`, subshells), execução indireta (`bash -c`, `node -e`, `python3 -c`, `eval`, `xargs`, `env`), além de exclusões, push na branch padrão, mesclagens, implantações, segredos e escrita externa sempre perguntam. Em comandos encadeados, todas as partes precisam corresponder. **Sempre permitir** aparece apenas em cartões `bash`. Modos escolhidos na tela inicial podem exigir nova seleção dentro da sessão ativa.
- **Estado do serviço**: Depende de slots internos da UI do DSH e da tabela `presets` em `cordis.patch.yml`; revalidar após atualizações do DSH.
- **Custo**: Gratuito. Sem APIs pagas nem custo de tokens de revisão automática em **Vibe Coding** ou **Perguntar apenas riscos**.
- **Privacidade e armazenamento**: Nada é enviado externamente. Regras ficam em `~/.dsh/dsh-approval-rules/rules.json` (ou `$DSH_HOME/dsh-approval-rules/rules.json`) e o cache do contorno do escudo no `localStorage` (`dsh-approval-rules:shield`).
- **Região e idioma**: Sem restrições. `/allow`, cartões e modos seguem os 9 idiomas do DSH.
- **Rede**: Funciona offline.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins ou execute `/allow off`.
- Remover: `./install.sh --remove` ou **Remover**; apague `~/.dsh/dsh-approval-rules/rules.json` manualmente se desejar.
