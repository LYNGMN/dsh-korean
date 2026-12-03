# Árvore de subagentes

Mostra os subagentes aninhados sob a sessão pai na barra lateral do DSH Desktop. Lê apenas o estado local da lista de sessões do DSH neste dispositivo, sem conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Árvore de subagentes** na página de plug-ins do DSH.
2. Execute ou abra uma sessão pai que possua subagentes.
3. Veja o contador no fim da linha pai e as linhas filhas exibidas logo abaixo.
4. Clique em uma linha filha, ou passe o mouse sobre a linha pai e clique em um item do cartão flutuante para abrir a sessão do subagente.
5. Passe o mouse sobre a linha pai e clique na seta para recolher ou expandir as linhas filhas.

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Ícone de contagem | Mostra o total de subagentes no fim da linha pai; fica azul se houver algum em execução. | Fim da linha pai |
| Cartão ao passar o mouse | Lista os subagentes e seus estados (Em execução, Concluído, Parado, Ocioso) e abre ao clicar. | Passar o mouse na linha pai |
| Linhas filhas em árvore | Exibe linhas filhas com linhas de conexão, ícone de estado e título abaixo da sessão pai. | Abaixo da linha pai |
| Recolher / expandir | Alterna a exibição das linhas filhas sob a sessão pai. | Passar o mouse → botão de seta |

Apenas leitura e navegação: não cria, interrompe nem exclui sessões.

## Limitações

- **Quantidade e tamanho**: Mantém cache em memória para até 200 sessões pai. Não há limite fixo por sessão pai, mas muitos subagentes alongam a barra lateral.
- **Limites de chamadas**: Não se aplica. Sem serviços externos; atualizações internas de projeção DSH ocorrem no máximo a cada 5 segundos por sessão (imediato ao passar o mouse).
- **Login e permissões**: Não se aplica. Sem conta, chave de API ou permissões extras.
- **Atualidade dos dados**: Assina em tempo real o estado de sessões do DSH. Sessões nunca abertas podem carregar o catálogo em segundo plano na primeira exibição.
- **Recursos indisponíveis**: Subagentes no modo `external` ficam de fora. O estado de recolher/expandir fica só na memória e volta a expandido ao reiniciar. Não cria, para, renomeia nem exclui subagentes pela árvore.
- **Estado do serviço**: O ícone final, o cartão e o botão de seta usam slots oficiais do DSH (`sidebar.session.row.trailing`, `sidebar.session.row.hover`, `sidebar.workspaces.session.row.action`); as linhas filhas são anexadas diretamente após o nó DOM da linha e podem sumir se uma atualização do DSH alterar o DOM.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia dados externamente nem grava arquivos em disco; mantém apenas cache e estado de exibição em memória.
- **Região e idioma**: Sem restrições. Rótulos e estados seguem o idioma ativo do DSH (9 idiomas).
- **Rede**: Funciona offline.

## Configurações

| Chave | Padrão | Significado |
|---|---|---|
| `nestedRows` | `true` | Defina como `false` para desativar as linhas filhas e o botão de seta, mantendo apenas o ícone final e o cartão ao passar o mouse. |

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins.
- Remover: `./install.sh --remove` ou **Remover**; não deixa pastas de dados.
