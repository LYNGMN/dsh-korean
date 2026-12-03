# Tecla Enter

Escolha se pressionar Enter envia ou insere uma quebra de linha no DSH Desktop, trate o Enter durante a composição IME em coreano com um único toque e preserve o texto após o cursor ao escolher no menu `/` ou `@`. Funciona apenas com eventos do navegador e `localStorage`, sem conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Tecla Enter** na página de plug-ins do DSH.
2. Abra **Configurações → Geral → Ao pressionar Enter** e escolha **Enviar** (padrão) ou **Nova linha**.
3. Ao digitar coreano com IME, basta pressionar Enter uma vez para enviar (ou quebrar linha).
4. Ao digitar `/comando` ou `@menção` antes de um texto existente e confirmar com Tab ou Enter, o texto seguinte permanece intacto.

## Recursos

| Ação | Detalhes | Ajuste / Mecanismo |
|---|---|---|
| Alternar Enviar / Nova linha | Adiciona **Ao pressionar Enter** nas configurações gerais. | **Configurações → Geral → Ao pressionar Enter** |
| Fila fixa enquanto ocupado | O envio normal durante a resposta vai sempre para a fila; o envio imediato (`steer`) usa o atalho dedicado. | `Cmd+Enter` (Enviar) / `Shift+Cmd+Enter` (Nova linha), `Ctrl` no Windows |
| Bloqueio de envio vazio | Bloqueia `Cmd/Ctrl+Enter` com campo vazio no estado `stop` para não disparar toda a fila de uma vez. | Proteção `busyMode === 'stop'` |
| Enter único no IME coreano | Memoriza Enter durante a composição coreana, reenvia um Enter 30 ms após `compositionend` e filtra duplicados (100 ms). | Controlador IME coreano |
| Proteção do texto seguinte | Salva o texto simples após o cursor antes de Tab/Enter, verifica em 0, 80 e 300 ms e restaura via `paste` sintético. | Guarda `TAIL_CHECKS_MS` |

Salva apenas `dsh-enter-keys:enterKey` no `localStorage`, sem alterar registros ou servidor.

## Tabela de teclas

| Tecla | Enviar (padrão) | Nova linha |
|---|---|---|
| Enter | Enviar (ocupado: **sempre na fila**) | Nova linha |
| Shift+Enter | Nova linha | Nova linha |
| Cmd+Enter (Ctrl+Enter no Windows) | **Orientar imediatamente** (bloqueado se vazio) | Enviar (ocupado: **sempre na fila**, bloqueado se vazio) |
| Shift+Cmd+Enter (Shift+Ctrl+Enter no Windows) | - | **Orientar imediatamente** |

Com o menu `/` ou `@` aberto, Enter confirma o item nos dois modos.

## Limitações

- **Quantidade e tamanho**: Armazena apenas uma preferência (`send` ou `newline`), sem limite de tamanho do texto. A restauração trata apenas texto simples após o cursor.
- **Limites de chamadas**: Não se aplica. Sem chamadas externas.
- **Login e permissões**: Não se aplica. Sem conta, chave ou permissão de servidor.
- **Atualidade dos dados**: Não se aplica. Mudanças sincronizam entre janelas do DSH via evento `storage`.
- **Recursos indisponíveis**: Outros IMEs (japonês, chinês etc.) seguem o padrão do DSH. Não restaura se selecionado por clique do mouse ou se houver chips/citações (`contenteditable="false"`) após o cursor. O armado expira após 1.000 ms.
- **Estado do serviço**: Usa captura de eventos em `conversation.input.overlay` e `paste` sintético; atualizações de DOM ou keymap do DSH podem exigir desativação.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia texto nem teclas externamente. Apenas `dsh-enter-keys:enterKey` fica no `localStorage`.
- **Região e idioma**: Sem restrições. Interface segue os 9 idiomas do DSH; o tratamento IME foca entrada em coreano.
- **Rede**: Funciona offline.

## Configurações e armazenamento

- Chave: `dsh-enter-keys:enterKey` no `localStorage` (padrão `send`, valores `send` | `newline`)
- Local: **Configurações → Geral → Ao pressionar Enter**

## Desativar e remover

- Desativar: desligue **Tecla Enter** na página de plug-ins para restaurar o comportamento original imediatamente.
- Remover: `./install.sh --remove` ou pela página de plug-ins.
