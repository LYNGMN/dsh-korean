# Atalhos de comandos

Acione plano, meta, compactar, permissão, modelo, busca na web e tema claro/escuro diretamente pelo teclado e exiba o modo de plano e a meta atual como chips abaixo da barra de entrada. Funciona inteiramente no DSH sem conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Atalhos de comandos** na página de plug-ins do DSH.
2. Feche completamente (⌘Q) e reabra o DSH. Os chips `Meta · Plano · Busca · Modelo` aparecem no canto inferior direito da barra de entrada.
3. Pressione os atalhos abaixo na conversa. No Windows e Linux, use Ctrl em vez de ⌘.

| Ação | macOS | Windows e Linux |
|---|---|---|
| Alternar modo de plano (`/plan`, `/plan off`) | ⌘⇧P | Ctrl+Shift+P |
| Definir ou pausar meta (`/goal`) | ⌘⇧G | Ctrl+Shift+G |
| Compactar histórico (`/compact`) | ⌘⇧C | Ctrl+Shift+C (Alt+Shift+C no Linux) |
| Escolher permissão (`/permission`) | ⌘⌥P | Ctrl+Alt+P |
| Escolher modelo (`/model`) | ⌘⇧M | Ctrl+Shift+M |
| Alternar busca na web (chip Busca) | ⌘⇧S | Ctrl+Shift+S |
| Alternar tema claro/escuro | ⌘⇧D | Ctrl+Shift+D |

4. Digite a meta e pressione ⌘⇧G para defini-la e limpar a entrada. Pressione com a entrada vazia para pausar ou retomar a meta.

## Recursos

| Recurso | Detalhes | Ferramentas e comandos |
|---|---|---|
| Modo de plano | Alterna pelo atalho ou chip **Plano**; fica azul quando ativo. | `/plan`, `/plan off` |
| Meta | Define, edita, pausa ou retoma a partir do texto e exibe a meta ativa no chip **Meta**. | `/goal`, `/goal edit`, `/goal pause`, `/goal resume` |
| Compactar | Compacta o histórico da conversa atual. | `/compact` |
| Permissão e modelo | Abre os seletores integrados do DSH na barra de entrada. | `/permission`, `/model` |
| Busca | Alterna o chip do plug-in de busca. | Chip de busca |
| Tema | Muda para escuro se a janela estiver clara e para claro se estiver escura. Mesmo com a configuração “Sistema”, fixa o oposto do que você vê. Funciona sem uma conversa aberta. | Configurações do DSH → Aparência |
| Personalizar teclas | Todos os atalhos aparecem em Atalhos do DSH (⌘/ ou Configurações → Geral → Editar atalhos). | Atalhos do DSH |

Este plug-in apenas envia um comando DSH ou abre um botão integrado; não altera arquivos. A única configuração que muda é a aparência do DSH (claro/escuro), pela tecla de tema.

## Limitações

- **Quantidade e tamanho**: Sete atalhos e dois chips (Plano e Meta). Em entradas estreitas, o chip Meta mostra só o ícone e o estado de pausa ou bloqueio.
- **Limites de chamadas**: Não se aplica. Não chama serviços externos.
- **Login e permissões**: Não se aplica. Sem conta ou chave. O atalho de permissão apenas abre o seletor.
- **Atualidade dos dados**: Reflete ao vivo o modo de plano e a meta da conversa no DSH sem guardar dados extras.
- **Recursos indisponíveis**: Limpar meta não tem atalho (use o banner ou `/goal clear`). No DSH web, o navegador reserva ⌘⇧ e os atalhos devem ser definidos manualmente. Se Busca estiver desativada, o atalho apenas explica o motivo.
- **Estado do serviço**: Depende do serviço de atalhos e espaços da entrada do DSH; reteste após atualizações do DSH.
- **Custo**: Gratuito. Chamadas de modelo disparadas por `/compact` ou `/plan` seguem o uso padrão do DSH.
- **Privacidade e armazenamento**: Não salva nem envia nada. Atalhos editados e o tema escolhido com a tecla de tema são salvos pelo DSH.
- **Região e idioma**: Rótulos dos chips e nomes de atalhos seguem o idioma ativo do DSH. As letras vêm dos comandos em inglês (S de Search, D de Dark, ⌘⌥P porque Plan usa P).
- **Rede**: Funciona offline; internet só é necessária quando um comando aciona um modelo.

## Desativar e remover

- Desativar temporariamente: desligue este cartão na página de plug-ins para restaurar o chip Plano padrão.
- Remover: execute `./install.sh --remove` ou clique em **Remover** em Plug-ins. Nenhum dado permanece.
