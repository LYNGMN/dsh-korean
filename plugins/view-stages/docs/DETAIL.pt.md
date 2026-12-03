# Etapas de trabalho

Adiciona a aba **Etapas** às visualizações da conversa no DSH Desktop e um chip de 6 pontos no cabeçalho para mostrar onde o fluxo Git da sessão está, da criação da branch à implantação, e o que aguarda sua aprovação. Também inclui a habilidade `git-message-writing` para escrever e validar mensagens de commit e PR.

Não é um plug-in oficial de Git ou da DeepSeek.

## Como usar

1. Ative **Etapas de trabalho** na página de plug-ins do DSH.
2. Abra uma conversa em um repositório Git (ou pasta pai com vários repositórios) e selecione a aba **Etapas** (ou pelo menu **…**).
3. Veja no cartão superior **Atual** a etapa vigente, commits/arquivos de saída e o próximo passo (ou clique no chip do cabeçalho).
4. Nas etapas de aprovação (Compartilhar, Mesclar, Publicar), aparece o selo **Aprovação necessária**. Clique em **Inserir no compositor** para colocar o pedido sugerido no cursor, revise e envie manualmente.
5. Use `/git-message-writing` (ou deixe o agente usá-la antes de commits e PRs) para formatar e validar mensagens.

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Rastreio em 6 etapas | Avalia **1. Branch → 2. Commit → 3. Verificar → 4. Compartilhar (Push · PR) → 5. Mesclar → 6. Deploy**. | Aba **Etapas** / chip |
| Evidência de verificação | Verifica comandos de teste/build aprovados na sessão (e edições posteriores) ou tarefas de verificação concluídas. | Etapa 3 **Verificar** |
| Prévia de saída | Lista até 20 títulos de commit pendentes, contagem de arquivos/linhas e até 30 alterações não commitadas excluídas. | Seção **Saída** |
| Status de PR no GitHub | Consulta PR, rascunho/fechado, checks de CI e revisão via `gh pr view`, alertando sobre login ou falhas. | Selos etapas 4–5 |
| Rastreio multi-repo | Em pastas com vários repositórios acompanha automaticamente o usado na sessão ou permite fixar um. | Seletor **Repositório** |
| Sugestão e glossário | Insere pedidos sugeridos sem envio automático e relaciona termos simples a termos Git. | **Inserir no compositor** / **Glossário** |
| Habilidade de mensagens | Registra `git-message-writing` e o validador `check-message.mjs` no DSH. | `/git-message-writing` |

Estritamente somente leitura: nunca executa `git fetch`, `git push`, `git merge` nem comandos de gravação.

## Limitações

- **Quantidade e tamanho**: Exibe até 20 commits de saída (título até 200 car.), 30 arquivos sem commit e 3 nomes de checks com falha. A busca multi-repo percorre até nível 3 e 600 pastas, listando até 40 repositórios; inspeciona os últimos 600 eventos e 60 comandos.
- **Limites de chamadas**: Não se aplica (sem APIs pagas). Consulta `/api/dsh-git-stage` a cada 10s quando visível; o servidor guarda cache de PR por 30s, branch base por 60s e lista de repos por 10s (limite de 5s por comando CLI).
- **Login e permissões**: Etapas 1–3 funcionam sem login. Consultar PR, checks e revisões nas etapas 4–5 exige `gh` CLI instalado e autenticado via `gh auth login`.
- **Atualidade dos dados**: O rodapé mostra a hora da leitura e atualiza a cada 10s, após uso de ferramentas e mudança de tarefas/estado (além de **Atualizar agora**). Como não roda `git fetch`, merges remotos de terceiros só aparecem após sincronização local.
- **Recursos indisponíveis**: Somente leitura: não cria branches, commits, pushes, merges nem tags diretamente. Não lê logs reais de deploy (infere por `wrangler.*`, `scripts.deploy` ou tags `v*`). Sem suporte a PRs fora do GitHub.
- **Estado do serviço**: Depende de slots oficiais do DSH (`conversation.view`, `conversation.session.header.utilities`, `skills`) e das saídas locais de `git` e `gh`; revalidar após atualizações.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia código nem conversas externamente (apenas `gh pr view` para a branch atual). Não grava arquivos em disco; apenas o repositório fixado por sessão fica no `localStorage` (`dsh-git-stage:repo:<sessionId>`).
- **Região e idioma**: Sem restrições. Interface, glossário e pedidos seguem o idioma do DSH (9 idiomas); as instruções da habilidade `git-message-writing` estão em coreano.
- **Rede**: Etapas 1–3 e a habilidade funcionam offline; internet é necessária apenas nas etapas 4–5 para consultas `gh` ao GitHub.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins; repositórios e histórico Git permanecem intocados.
- Remover: `./install.sh --remove` ou **Remover**; não deixa pastas de dados (apenas chaves opcionais `dsh-git-stage:repo:*` no `localStorage`).
