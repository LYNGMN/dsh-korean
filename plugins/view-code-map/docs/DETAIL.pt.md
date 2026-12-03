# Mapa de código

Adiciona a aba **Mapa de código** às visualizações da conversa no DSH Desktop com resumo do projeto, impacto após alterações, notas locais do repositório e 6 ferramentas nativas para a IA. Analisa localmente via `codebase-memory-mcp` sem chaves de API extras.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Baixe o binário [Codebase Memory v0.12.1](https://github.com/DeusData/codebase-memory-mcp/releases/tag/v0.12.1) para seu sistema e coloque-o em um local acessível ao DSH (`/opt/homebrew/bin`, `/usr/local/bin`, `~/.local/bin`, etc.) ou defina o caminho absoluto em `executable`.
2. Ative **Mapa de código** na página de plug-ins do DSH.
3. Abra uma conversa em um repositório Git e selecione a aba **Mapa de código** (ou pelo menu **…**). Repositórios com até 5.000 arquivos rastreados ativam automaticamente; os maiores exibem **Ativar neste repositório**.
4. Ao pedir alterações de código, envia locais e notas relevantes à IA e depois mostra **Locais para verificar juntos**, onde **Pedir verificação** insere uma solicitação no compositor sem enviar.
5. Expanda **Buscar diretamente · Referências da IA** para procurar símbolos, ver **Chamadores** ou **Estrutura**, ou salve notas em **Memória e cuidados do projeto**.

## Ferramentas para a IA

6 ferramentas nativas registradas para o agente do DSH:

| Uso | Ação | Ferramenta |
|---|---|---|
| Localizar símbolos/arquivos | Pesquisa no mapa por nome, caminho ou palavras-chave (1–12 resultados, padrão 8). | `code_find` |
| Estrutura de arquivo | Lista declarações e intervalos de linhas (até 60 símbolos) sem ler o arquivo todo. | `code_outline` |
| Trecho delimitado | Lê apenas o bloco de um símbolo por `qualified_name` (10–160 linhas, padrão 120). | `code_snippet` |
| Rastrear chamadas | Rastreia chamadores (`inbound`), chamados (`outbound`) ou ambos em 1–3 saltos. | `code_trace` |
| Lembrar resumo e notas | Recupera áreas, arquivos centrais e notas locais salvas. | `code_recall` |
| Salvar nota local | Salva `decision`, `caution` ou `fact` apenas quando o usuário pede ou confirma. | `code_remember` |

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Visão geral do projeto | Resume `README.md` (até 220 car.), áreas-chave, arquivos centrais (até 6) e **Estrutura** embutida. | **Visão geral do projeto** |
| Impacto e solicitação | Compara a árvore de trabalho antes/depois do pedido e insere uma verificação preservando rascunho e anexos. | **Locais para verificar juntos** / **Todas as alterações desde o último commit** |
| Abrir na barra lateral | Clicar em um arquivo abre na barra lateral direita do DSH (na linha correspondente). | Clique no arquivo |
| Memória do projeto | Salva, lembra e exclui notas locais de `Cuidado`, `Decisão` e `Fato` por repositório. | **Memória do projeto** / `code_remember` |
| Cobertura não lida | Separa código não mapeado, arquivos parciais (salta para a linha do erro), ilegíveis (até 12 cada), formatos desconhecidos (top 5) e arquivos não-código. | **Cobertura não lida** |
| Assistência automática | Anexa até 3 locais e 3 notas a pedidos de código e complementa saídas de `bash`/`grep`, `read` e `edit`/`write`. | `agent/pre-step`, `tools/post-execute` |

Nunca altera arquivos-fonte do repositório; grava apenas em `~/.dsh/dsh-code-map/` e insere rascunhos quando solicitado.

## Limitações

- **Quantidade e tamanho**: Ativação automática até 5.000 arquivos Git rastreados (`MAX_SURVEY_FILES`); acima exige ativação manual. O snapshot por pedido acompanha até 256 caminhos e 16 MiB; o impacto lista até 8 arquivos e 8 chamadores (12 arquivos e 8 impactos vs HEAD). Dicas de prompt anexam até 3 locais e 3 notas; notas de ferramentas até 5 definições / 1.400 car.; memória guarda até 60 notas por repo (400 car., 8 arquivos cada); listas não lidas mostram até 12 arquivos e `code_snippet` de 10–160 linhas (6.000 car.).
- **Limites de chamadas**: Não se aplica (sem API paga externa). Indexação expira em 120s e consultas em 6s; dicas de prompt em 950ms, notas de busca/leitura em 300ms e impacto pós-edição em 600ms para não atrasar o agente.
- **Login e permissões**: Sem conta nem chaves de API extras. Requer o binário `codebase-memory-mcp` no PATH ou em `executable`, além de permissão de leitura local.
- **Atualidade dos dados**: Reindexa após turnos com alteração de arquivos (ignora turnos sem mudança em até 10 min). A aba atualiza a cada 8s (2.2s durante indexação) ou por **Atualizar mapa**.
- **Recursos indisponíveis**: Não funciona fora de repositórios Git. Pedidos simultâneos na mesma árvore ou troca de pasta inviabilizam o escopo do pedido. Arquivos não lidos e chamadas dinâmicas em execução não aparecem em **Chamadores**. **Pedir verificação** não envia sozinho. A memória bloqueia segredos e tokens.
- **Estado do serviço**: Depende de `codebase-memory-mcp` (v0.12.1) e dos hooks/slots do DSH (`agent/pre-step`, `tools/post-execute`, `conversation.view`, `sidebarRight`).
- **Custo**: Gratuito. Indexação e notas rodam localmente sem chaves pagas (locais e notas referenciados entram no pedido ao modelo do DSH).
- **Privacidade e armazenamento**: Cache (`engine/`), preferências (`workspaces/`), notas (`memories/`), config `.gs` (`engine/xdg-config/`) e métricas (`metrics.ndjson`, para acima de 1 MiB, sem código nem prompts) ficam em `~/.dsh/dsh-code-map/` (ou `$DSH_HOME/dsh-code-map/`).
- **Região e idioma**: Sem restrições. A interface segue o idioma do DSH (9 idiomas) com glossário coreano-inglês (até 10 termos); a busca do motor é voltada ao inglês e as saídas das ferramentas de IA são em inglês.
- **Rede**: Indexação, busca e memória funcionam offline; internet é necessária apenas para baixar `codebase-memory-mcp` inicialmente e para o chat do DSH.

## Configurações e conexão

| Chave | Padrão | Significado |
|---|---|---|
| `executable` | `codebase-memory-mcp` | Caminho absoluto para o executável `codebase-memory-mcp` |

Pasta de dados: `~/.dsh/dsh-code-map/` (ou `$DSH_HOME/dsh-code-map/`); rota local: `/api/dsh-code-map`.

## Desativar e remover

- Desativar: clique em **Desativar mapa neste repositório** no rodapé da aba ou desligue o cartão em Plug-ins; o índice e as notas locais permanecem.
- Remover: `./install.sh --remove` ou **Remover**; apague `~/.dsh/dsh-code-map/` manualmente se não precisar mais.
