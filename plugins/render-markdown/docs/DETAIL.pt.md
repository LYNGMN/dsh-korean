# Markdown

Aprimora a exibição e a interação com Markdown nas respostas do chat e nas prévias da barra lateral direita com seis recursos integrados. Tudo roda localmente no dispositivo, sem servidores externos, contas ou chaves de API.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Markdown** na página de plug-ins do DSH.
2. Em **Recursos** na página de detalhes do plug-in, ative ou desative individualmente a prévia de notas, diagramas, links de caminho, prévia de blocos Markdown e botões de rolagem (aplicação imediata sem reiniciar).
3. Use diretamente sobre notas de rodapé, blocos ```` ```mermaid ```` / ```` ```mmd ```` ou ```` ```markdown ```` / ```` ```md ```` no chat e no cabeçalho das prévias de arquivo à direita.

Exemplos de uso:

- Passar o cursor sobre uma nota de rodapé para pré-visualizar e clicar para alternar entre texto e nota
- Alternar um bloco ```` ```mermaid ```` entre diagrama e código, ampliar em tela cheia ou exportar em SVG/PNG/`.mmd`
- Clicar em Modo de leitura (olho), Copiar arquivo inteiro ou Baixar arquivo no cabeçalho da prévia lateral

## Recursos

| Ação | Detalhes | Ferramentas e opções |
|---|---|---|
| Prévia de notas de rodapé | Mostra notas ao passar o cursor ou focar e salta entre citação e nota ao clicar. | Opção `footnote` (padrão ativado) |
| Diagramas | Desenha blocos ```` ```mermaid ```` / ```` ```mmd ```` nas cores do tema DSH com código-fonte, cópia, zoom em tela cheia e exportação SVG/PNG/`.mmd`. | Opção `mermaid` (padrão ativado) |
| Links de caminho | Torna caminhos absolutos existentes em código em linha na prévia Markdown clicáveis (abre aba ou mostra no Finder via `↗`). | Opção `pathLinks` (padrão ativado) |
| Prévia de blocos Markdown | Renderiza blocos ```` ```markdown ```` / ```` ```md ```` no chat como cartões formatados com código-fonte, cópia e salvamento `.md`. | Opção `markdownCard` (padrão ativado) |
| Botões de rolagem | Exibe botões flutuantes para topo/fim em visualizações `/plan`, documentos Markdown e arquivos de texto/código. | Opção `scrollNav` (`Desativado` · `Ao rolar` · `Sempre`, padrão `Ao rolar`) |
| Ferramentas de documento e arquivo | Adiciona barra Copiar tudo / Baixar em prévias `/plan` e botões de Modo de leitura, Copiar arquivo inteiro e Baixar nos cabeçalhos de texto/Markdown/código/CSV/TSV/HTML. Clicar no caminho do cabeçalho da prévia ou da lista de arquivos (ou pressionar Enter) copia o caminho completo. | Sempre ativo |

Este plug-in apenas exibe e exporta conteúdo; nunca altera arquivos do espaço de trabalho nem o histórico do chat.

## Limitações

- **Quantidade e tamanho**: Diagramas Mermaid têm limite de 50.000 caracteres (`MAX_TEXT`), 500 arestas (`MAX_EDGES`) e cache de 60 itens. Links de caminho reconhecem caminhos de 4 a 1.024 caracteres (`MAX_PATH`) com cache de até 500 verificações. Nomes `.md` gerados por título têm limite de 60 caracteres. Botões de rolagem aparecem apenas quando a área rolável passa de 160 px e ocultam o botão da extremidade a menos de 80 px do topo ou fim.
- **Limites de chamadas**: Não se aplica. Sem chamadas a APIs externas; renderiza localmente no navegador.
- **Login e permissões**: Sem necessidade de conta ou chave. Cópia e download completos usam o serviço `remote.workspaceFiles.readBytes` do DSH.
- **Atualidade dos dados**: Não se aplica. Lê diretamente o chat aberto, o DOM de prévia e os arquivos atuais.
- **Recursos indisponíveis**: Planilhas binárias como `.xlsx` não recebem botões no cabeçalho. O botão de Modo de leitura (olho) aplica-se apenas a visualizadores de texto e Markdown e o estado por aba fica somente em memória. Cartões Markdown permitem apenas links seguros `http://`, `https://` e `mailto:`, sem `innerHTML`.
- **Estado do serviço**: Depende dos slots do DSH (`conversation.chat.markdown.fence`, `sidebar.right.tab.document.action`) e da estrutura DOM; revalidar após atualizações do DSH.
- **Custo**: Gratuito. Usa Mermaid empacotado localmente sem serviços pagos.
- **Privacidade e armazenamento**: Nada é enviado externamente. Armazena apenas as cinco opções em `localStorage` (`dsh-markdown:options`); o estado do modo de leitura fica apenas em memória.
- **Região e idioma**: Sem restrições regionais. Configurações, botões e avisos suportam os 9 idiomas do DSH.
- **Rede**: Não necessária. Funciona totalmente offline.

## Configurações

Ajustadas em **Recursos** na página de detalhes (chave `localStorage`: `dsh-markdown:options`):

| Chave | Padrão | Significado |
|---|---|---|
| `footnote` | `true` | Prévia de notas e salto entre texto e nota |
| `mermaid` | `true` | Renderização de diagramas Mermaid/mmd |
| `pathLinks` | `true` | Links clicáveis para caminhos absolutos |
| `markdownCard` | `true` | Cartões formatados para blocos markdown/md |
| `scrollNav` | `'auto'` | Botões de rolagem (`'off'`, `'auto'`, `'always'`) |

## Desativar e remover

- Desativar: Desligue recursos individuais na página de detalhes ou desative **Markdown** na página de plug-ins do DSH.
- Remover: Execute `./install.sh --remove` ou remova pela UI. Apenas a chave `dsh-markdown:options` no `localStorage` permanece.
