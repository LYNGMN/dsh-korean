# Comandos GPSM

Ajuda você a escolher skills dos pacotes `gstack`, `pstack`, `superpowers` e `matt` por função de desenvolvimento no DeepSeek Harness (DSH). Exibe os 17 guias por função incluídos no plug-in (se existir `~/.agents/skills/gpsm`, ele tem prioridade) como o grupo **GPSM** no menu `/` e, ao enviar, coloca na mensagem o guia escolhido adaptado a este computador. Se faltarem os quatro pacotes, verifique e complete com `/gpsm-setup`.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Comandos GPSM** na página de plug-ins do DSH. Na primeira vez, digite `/gpsm-setup` no compositor para ver se os quatro pacotes podem ser chamados no DSH e `/gpsm-setup instalar` para completar o que falta.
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
| Verificar e instalar pacotes | `/gpsm-setup` mostra, por pacote, as skills prontas, as que só existem com o nome original (`/review`) e as que faltam; `/gpsm-setup instalar` baixa só os pacotes que faltam em um commit fixo e cria wrappers `~/.dsh/skills/<pacote>-<nome>.md`. Se um guia tiver skills faltando, a IA sugere a instalação pela ferramenta `gpsm_setup`, que só instala depois que você mesmo clicar para aprovar na janela de aprovação do DSH. | `/gpsm-setup`, `gpsm_setup` |
| Corpo adaptado a este computador | Ao enviar, preenche a tabela de executáveis do guia com caminhos reais, marca as skills que faltam como não instaladas e as que só existem com o nome original como ainda sem nome GPSM neste computador (com o `/nome` atual). As linhas do menu também mostram essas contagens. | `GET /api/dsh-gpsm` |
| Interface em 9 idiomas | Traduz títulos, resumos, chips e cabeçalhos para 17 funções integradas (índice `gpsm` + 16 fluxos). | `ROLE_TITLE`, `ROLE_SUMMARY` |

Apenas lê os arquivos de guia. Só grava arquivos quando você digita `/gpsm-setup instalar` ou aprova `gpsm_setup` na janela de aprovação, e nunca mexe em arquivos que já existem.

## Limitações

- **Quantidade e tamanho**: Títulos e resumos integrados em 9 idiomas cobrem 17 funções (incluindo o índice `gpsm`). Guias `gpsm-*` extras usam o título e o resumo do próprio arquivo.
- **Limites de chamadas**: Sem APIs externas. O menu e o corpo só leem arquivos locais via `GET /api/dsh-gpsm` (atualização ao focar a janela limitada a cada 5 segundos). Só `/gpsm-setup instalar` baixa repositórios do GitHub com `git`, uma vez por pacote.
- **Login e permissões**: Sem conta ou chave de API. O menu requer apenas permissão de leitura na pasta pessoal; a instalação requer o executável `git` e permissão de escrita em `~/.agents/sources` e `~/.dsh/skills`. `gpsm_setup`, quando chamado pela IA, sempre abre uma janela de aprovação, independentemente das configurações de permissão.
- **Atualidade dos dados**: Relê o disco com `cache-control: no-store` ao abrir o menu, ao focar (5 s) e ao enviar, refletindo edições sem reiniciar o DSH.
- **Recursos indisponíveis**: Não executa o código das skills baixadas. Etapas que precisam das ferramentas `bin/` ou do navegador (`browse`) do gstack exigem a instalação oficial do gstack à parte (`./setup`, requer bun). Não atualiza as fontes baixadas para versões novas, e alguns fluxos do `pstack` são exclusivos de Claude Code / Codex. `codex` e `claude-code` (gstack), `using-superpowers`, e `poteto-mode` e `poteto-help` (pstack) ficam de fora no DSH de propósito. Wrappers novos podem só aparecer no `/` depois de fechar o DSH com ⌘Q e abri-lo de novo. Arquivos iguais em `~/.dsh/skills/gpsm*.md` duplicam entradas no `/`. Exclusivo da Web GUI (não aparece em `headless`/CLI).
- **Estado do serviço**: Depende de `inputTriggers`, `uiConversation.userText` e `conversation.user.text.node`; se os pacotes externos mudarem, os guias também precisam ser ajustados. A instalação requer acesso ao GitHub (`garrytan/gstack`, `obra/superpowers`, `backnotprop/pstack`, `mattpocock/skills`), e os commits fixos mudam quando a versão deste plug-in sobe.
- **Custo**: Plug-in gratuito; o guia completo expandido consome tokens de entrada no provedor LLM conforme seu tamanho.
- **Privacidade e armazenamento**: Não envia nada para fora. Ao instalar, baixa as fontes em `~/.agents/sources/<autor>/<repositório>` (ou em `~/.dsh/dsh-gpsm/sources`, se já houver outra pasta ali) e cria wrappers em `~/.dsh/skills/<pacote>-<nome>.md`. Baixar os quatro pacotes ocupa cerca de 150MB. Ao enviar, o guia e seu texto seguem para o provedor LLM ativo.
- **Região e idioma**: Sem restrições. As 17 funções integradas seguem os 9 idiomas do DSH, enquanto o corpo de `SKILL.md` e funções extras mantêm o idioma do arquivo em disco.
- **Rede**: Menu e chips funcionam offline. Enviar a mensagem para receber recomendações da IA exige internet para o provedor LLM, e baixar as fontes com `/gpsm-setup instalar` exige conexão com o GitHub (normalmente algumas dezenas de segundos).

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins do DSH.
- Remover: `./install.sh --remove` ou **Remover**. Os arquivos criados pela instalação continuam: apague em `~/.dsh/skills` os arquivos com a marca `@dsh-korean/commands-gpsm` abaixo da primeira linha e a pasta `~/.dsh/dsh-gpsm`. Os pacotes baixados em `~/.agents/sources` podem ser usados por outras ferramentas, então confira antes de apagá-los.
