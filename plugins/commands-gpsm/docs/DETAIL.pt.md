# Comandos GPSM

Ajuda você a escolher skills dos pacotes `gstack`, `pstack`, `superpowers` e `matt` por função de desenvolvimento no DeepSeek Harness (DSH). Lê `~/.agents/skills/gpsm/*/SKILL.md` e `~/.agents/skill-hints.json` para exibir o grupo **GPSM** no menu `/` e expandir o guia escolhido ao enviar.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Comandos GPSM** na página de plug-ins do DSH (requer arquivos em `~/.agents/skills/gpsm/*/SKILL.md`).
2. Digite `/` no compositor e escolha uma função em **GPSM**, ou filtre pelo comando ou título (ex.: `/gpsm-re`, `/rev`).
3. Após inserir o chip (ex.: `GPSM · Revisão`), escreva seu contexto antes ou depois dele e envie.
4. A IA lista as skills adequadas, recomenda 1 ou 2 com justificativa para o seu caso e aguarda você escolher qual executar.

Exemplos:

- `/gpsm-plan` Redesenhar o fluxo de login OAuth
- `/gpsm-review` Conferir mudanças antes de abrir o PR de cobrança
- `/gpsm-test` Criar teste de regressão para timeouts da API
- `/gpsm` Descobrir a função certa para a tarefa atual

## Recursos

| Ação | Detalhes | Ferramentas / Rota |
|---|---|---|
| Grupo GPSM no `/` | Adiciona o grupo **GPSM** (`order: 1.5`, entre comandos e skills) com busca por função, comando ou subsequência. | Menu `/` → **GPSM** |
| Chip de função | Insere `GPSM · <função>` no compositor e exibe o mesmo chip compacto nas mensagens enviadas no histórico. | `inputTriggers`, `conversation.user.text.node` |
| Expansão ao vivo | Ao enviar, relê `GET /api/dsh-gpsm` (`no-store`) e injeta o bloco `<gpsm-guide>` completo para a IA. | `GET /api/dsh-gpsm` |
| Interface em 9 idiomas | Traduz títulos, resumos, chips e cabeçalhos para 17 funções integradas (índice `gpsm` + 16 fluxos). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Apenas lê arquivos locais de guia e expande o chip selecionado ao enviar, sem alterar arquivos em disco.

## Limitações

- **Quantidade e tamanho**: Títulos e resumos integrados em 9 idiomas cobrem 17 funções (incluindo o índice `gpsm`). Guias `gpsm-*` extras usam o título e o resumo do próprio arquivo.
- **Limites de chamadas**: Não se aplica. Sem APIs externas; leitura local via `GET /api/dsh-gpsm` (atualização ao focar a janela limitada a cada 5 segundos).
- **Login e permissões**: Sem conta ou chave; requer apenas permissão de leitura em `~/.agents/skills/gpsm` e `~/.agents/skill-hints.json`.
- **Atualidade dos dados**: Relê o disco com `cache-control: no-store` ao abrir o menu, ao focar (5 s) e ao enviar, refletindo edições sem reiniciar o DSH.
- **Recursos indisponíveis**: Se `~/.agents/skills/gpsm` não existir ou estiver vazio, o grupo GPSM não aparece. O plug-in entrega guias para recomendação, mas não instala nem executa por conta própria `gstack`, `pstack`, `superpowers` ou `matt` (alguns fluxos do `pstack` são exclusivos de Claude Code / Codex). Arquivos iguais em `~/.dsh/skills/gpsm*.md` duplicam entradas no `/`. Exclusivo da Web GUI (não aparece em `headless`/CLI).
- **Estado do serviço**: Depende de `inputTriggers`, `uiConversation.userText` e `conversation.user.text.node`; atualize seus `SKILL.md` se os pacotes externos mudarem.
- **Custo**: Plug-in gratuito; o guia completo expandido consome tokens de entrada no provedor LLM conforme seu tamanho.
- **Privacidade e armazenamento**: Não grava dados nem envia nada por conta própria; lê apenas `~/.agents/skills/gpsm/*/SKILL.md` e `~/.agents/skill-hints.json`. Ao enviar, o guia e seu texto seguem para o provedor LLM ativo.
- **Região e idioma**: Sem restrições. As 17 funções integradas seguem os 9 idiomas do DSH, enquanto o corpo de `SKILL.md` e funções extras mantêm o idioma do arquivo em disco.
- **Rede**: Menu e chips funcionam offline; enviar a mensagem para receber recomendações da IA exige internet para o provedor LLM.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins do DSH.
- Remover: `./install.sh --remove` ou **Remover**; os arquivos originais em `~/.agents/skills/gpsm` não são apagados.
