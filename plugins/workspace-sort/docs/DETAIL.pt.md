# Ordenação de espaço de trabalho

Define o critério e a direção de ordenação das sessões separadamente para cada espaço de trabalho na barra lateral do DSH. Usa apenas o estado local das sessões e carimbos de criação, sem conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Ordenação de espaço de trabalho** na página de plug-ins do DSH.
2. Abra o menu **…** (ou clique com o botão direito) em um espaço de trabalho na barra lateral.
3. Passe o mouse sobre **Ordenar por** e escolha o critério (**Última atualização**, **Data de criação**, **Nome**, **Ordem personalizada**).
4. Se quiser, escolha **Decrescente** ou **Crescente** na parte inferior do submenu (datas iniciam decrescentes, nomes crescentes; desativado em Ordem personalizada).
5. Marcas de seleção indicam a opção ativa, aplicada imediatamente apenas à pasta escolhida.

## Recursos

| Ação | Detalhes | Controles |
|---|---|---|
| Por última atualização | Ordena sessões pela atividade mais recente (`updatedAt`). | Menu da pasta → **Ordenar por** → **Última atualização** |
| Por data de criação | Ordena pelo momento de criação da sessão (`createdAt`). | Menu da pasta → **Ordenar por** → **Data de criação** |
| Por nome | Ordena títulos de forma natural (hangul antes de latino, números por valor). | Menu da pasta → **Ordenar por** → **Nome** |
| Ordem personalizada | Desativa a ordenação automática e mantém a ordem manual. | Menu da pasta → **Ordenar por** → **Ordem personalizada** |
| Inverter direção | Alterna entre **Decrescente** e **Crescente**. | **Ordenar por** → **Decrescente** / **Crescente** |
| Manutenção automática | Reordena pastas configuradas quando há novidades; arrastar uma sessão manualmente volta para Ordem personalizada. | Automático na barra lateral |

Altera apenas a ordem de exibição (`setSessionOrder`) da pasta selecionada e preferências locais do navegador, sem modificar registros ou outras pastas.

## Limitações

- **Quantidade e tamanho**: Sem limite de sessões. Mantém fixadas no topo e arquivadas na base; sessões sem título ou data ficam no fim de seu grupo.
- **Limites de chamadas**: Não se aplica. Sem serviços externos; usa apenas a rota local autenticada `GET /api/workspace-sort/created` para **Data de criação**.
- **Login e permissões**: Não se aplica. Sem conta ou chave.
- **Atualidade dos dados**: Reordena em tempo real ao atualizar a lista. **Data de criação** lê `createdAt` dos cabeçalhos locais e fica desativada se falhar.
- **Recursos indisponíveis**: Não ordena os próprios espaços de trabalho nem altera o filtro global do DSH. Blocos fixados e arquivados permanecem separados.
- **Estado do serviço**: Usa o store interno de `sidebar.workspaces` em vez de API pública. Se uma atualização do DSH mudar a estrutura, o menu se oculta sem alterar nada.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia dados para fora. A rota local retorna apenas `{ sessionId: createdAtMs }` sem títulos ou conteúdo. Preferências ficam em `localStorage` (`lyngmn.dsh-workspace-sort.v2`).
- **Região e idioma**: Sem restrições. Textos seguem o idioma do DSH (9 idiomas); a comparação por **Nome** usa `Intl.Collator('ko', { numeric: true })`.
- **Rede**: Funciona offline.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins; a ordem atual permanece e apenas a reordenação automática para.
- Remover: `./install.sh --remove` ou **Remover**; a chave `lyngmn.dsh-workspace-sort.v2` no navegador pode ser apagada manualmente.
