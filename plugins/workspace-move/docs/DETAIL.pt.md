# Mover espaço de trabalho

Move conversas na barra lateral do DSH para outro espaço de trabalho ou envia conversas indesejadas para a Lixeira. Lida apenas com registros locais do DSH neste dispositivo, sem conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Mover espaço de trabalho** na página de plug-ins do DSH.
2. Abra o menu **…** da conversa desejada.
3. Escolha **Mover para espaço de trabalho**.
4. Selecione o destino e clique em **Mover**.
5. Clique em **Fechar** ou em **Desfazer** caso queira reverter.
6. Para a conversa aberta no momento, escolha **Reiniciar e mover** e feche/reabra o DSH; o mesmo ID de sessão é mantido.

Você também pode **arrastar e soltar** uma conversa sobre outro espaço de trabalho na barra lateral.

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Mover imediatamente | Move uma conversa fechada mantendo ID, título e histórico. | Menu `…` → **Mover para espaço de trabalho** → **Mover** |
| Reiniciar e mover | Agenda a movimentação da conversa aberta para a próxima abertura com o mesmo ID e selo de destino. | Confirmação → **Reiniciar e mover** |
| Cancelar agendamento | Cancela a movimentação agendada sem alterar a conversa. | Confirmação → **Cancelar agendamento** |
| Arrastar e soltar | Arraste uma linha de conversa até outro espaço de trabalho. | Barra lateral |
| Desfazer | Retorna a conversa recém-movida ao espaço original. | Resultado → **Desfazer** |
| Excluir sessão | Envia o registro para a Lixeira e remove da lista. | Menu `…` → **Excluir sessão** |

## Limitações

- **Quantidade e tamanho**: Uma sessão por vez, limite padrão de 16 MiB compactado (`maxArtifactBytes` 16777216 bytes).
- **Limites de chamadas**: Não se aplica. Sem serviços externos.
- **Login e permissões**: Não se aplica. Sem conta ou chave; usa a rota local autenticada `/api/workspace-move`.
- **Atualidade dos dados**: Não se aplica. Opera nos registros locais; movimentos agendados ocorrem na próxima abertura.
- **Recursos indisponíveis**: Conversas abertas exigem **Reiniciar e mover**. Não move subagentes, pastas ausentes, sessões abertas em outra janela nem várias sessões de uma vez.
- **Estado do serviço**: Atualiza cabeçalhos e listas locais na ausência de recurso nativo; revalidar após atualizações do DSH.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia dados externamente. Mantém até 5 backups em `~/.dsh/dsh-workspace-move/backups/` e envia exclusões para `~/.Trash`.
- **Região e idioma**: Sem restrições. Menus, janelas e avisos seguem o idioma ativo do DSH, independentemente do idioma da conversa.
- **Rede**: Funciona offline.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins.
- Remover: `./install.sh --remove` ou **Remover**; apague `~/.dsh/dsh-workspace-move/` manualmente se quiser.
