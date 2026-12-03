# Visualização de plano

Adiciona uma aba **Plano** às visualizações da conversa no DSH Desktop e um chip de progresso no cabeçalho do chat para manter tarefas e planos `/plan` na mesma tela. Lê apenas eventos locais de sessão do DSH, sem conta ou chave.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Visualização de plano** na página de plug-ins do DSH.
2. Abra uma conversa e selecione a aba **Plano** no topo (ou pelo menu **…**).
3. Quando houver tarefas, o chip `2/4` aparece no canto superior direito do chat; clique para ver o resumo rápido.
4. Se o agente parar com tarefas pendentes, clique em **Continuar** (se houver rascunho no compositor, apenas anexa ao texto sem apagar nem enviar).
5. Em um plano enviado, use **Ver no chat**, **Copiar tudo** ou **Baixar** no canto superior direito.

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Acompanhamento ao vivo | Barra de progresso, tempo decorrido, horários de início/fim e **Ver no fluxo de execução**. Mantém a lista entre turnos e guarda os anteriores em **Tarefas anteriores**. | Aba **Plano** → **Tarefas** / **Tarefas anteriores** |
| Chip de progresso | Exibe `concluídas/total` e ponto de pausa no cabeçalho do chat. | Chip no cabeçalho |
| Continuar | Envia pedido para retomar tarefas pendentes (até 5 nomeadas) após pausa ou erro. | Botão **Continuar** |
| Planos enviados | Renderiza planos de `/plan` (`exit_plan_mode`) do mais recente ao mais antigo e marca etapas equivalentes às tarefas. | Aba **Plano** → **Planos enviados** |
| Ir, copiar, baixar | Salta para a mensagem no chat, copia o Markdown bruto ou baixa um arquivo `.md` UTF-8. | **Ver no chat** / **Copiar tudo** / **Baixar** |
| Botões de rolagem | Botões flutuantes topo/fim quando a rolagem passa de 160px, seguindo `dsh-markdown:options`. | Botões flutuantes |

Somente leitura nos arquivos do projeto; interage com o compositor, área de transferência ou downloads apenas quando você clica.

## Limitações

- **Quantidade e tamanho**: **Continuar** lista no máximo 5 tarefas pendentes pelo nome (`+N mais` para o restante). O nome do arquivo `.md` baixado limita o título a 60 caracteres (`plan.md` como padrão).
- **Limites de chamadas**: Não se aplica. Sem chamadas externas; assina apenas eventos de sessão do DSH.
- **Login e permissões**: Não se aplica. Sem conta ou chave.
- **Atualidade dos dados**: Atualiza em tempo real por `todo/write` e `exit_plan_mode`; itens em andamento atualizam o cronômetro a cada 1 segundo.
- **Recursos indisponíveis**: **Continuar** fica oculto em subagentes ou enquanto o agente executa/envia. Marcações automáticas exigem linhas quase idênticas e não aparecem sem eventos `todo_write` posteriores. Não há edição direta do plano ou tarefas na aba.
- **Estado do serviço**: Usa slots oficiais (`conversation.view`, `conversation.session.header.utilities`) e lê `todo/write`, `exit_plan_mode` e `dsh-markdown:options`; revalidar após atualizações do DSH.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia dados externamente nem cria pasta própria. Lê `dsh-markdown:options` do `localStorage` e grava `.md` apenas ao clicar em **Baixar**.
- **Região e idioma**: Sem restrições. Rótulos, horários e texto de retomada seguem o idioma ativo do DSH (9 idiomas).
- **Rede**: Visualização, cópia e download funcionam offline; enviar **Continuar** exige conexão normal do chat.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins; conversas e planos permanecem intactos.
- Remover: `./install.sh --remove` ou **Remover**; não deixa pastas de dados.
