# Blocos de terminal

Exibe blocos de código shell (`bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal`) nas respostas do DSH como uma janela escura de terminal, abre o terminal à direita para executar com um clique e mostra a saída ao vivo abaixo do cartão.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Blocos de terminal** na página de plug-ins do DSH.
2. Quando surgir um bloco shell no chat, revise o comando e clique no botão azul Executar (`▶`) no canto superior direito.
3. A aba do terminal à direita abre e executa o comando enquanto **Tela de saída** mostra o progresso e o tempo (`Em execução · Ns`).
4. Clique em Parar (`■`) para enviar `Ctrl+C`. Blocos com espaços reservados (`<name>`, `YOUR_API_KEY` etc.) são inseridos sem pressionar Enter (`Aguardando Enter`) para edição prévia.

Exemplos de uso:

- Executar comandos `bash` ou `zsh` de uma ou várias linhas em sequência com um clique
- Expandir blocos com mais de 14 linhas (`Mostrar tudo`), quebrar linhas longas ou copiar comandos limpos
- Copiar saída, recolher para resumo de 2 linhas ou ir ao terminal pela **Tela de saída**

## Recursos

| Ação | Detalhes | Ferramentas e controles |
|---|---|---|
| Cartão de terminal | Mostra `bash`, `sh`, `zsh`, `shell`, `fish`, `console`, `terminal` com prefixo `$` (recolhe acima de 14 linhas). | Slot `conversation.chat.markdown.fence` |
| Execução em cadeia | Remove comentários `#` e linhas vazias, une com `&&` e para na primeira falha. | Botão Executar (`▶`) (`webTerminals`, `sidebarRight`) |
| Tela de saída ao vivo | Renderiza cores ANSI e URLs clicáveis abaixo do cartão com contagem de linhas, cópia, resumo de 2 linhas e `Ir para o fim`. | Painel **Tela de saída** |
| Proteção de campos | Detecta `<name>`, `YOUR_*`, `MY_*`, `REPLACE_ME`, `CHANGE_ME`, `your-*`, `=...` e insere sem executar (`Aguardando Enter`). | **Colocar no terminal** / Parar (`■`) |
| Controle de execução | Bloqueia outros cartões durante a execução (`zsh`, `bash`, `fish`), marca **Executado** e confirma antes de repetir. | Parar (`■`) / Confirmação |
| Colagem de blocos | Envia blocos `if`/`for` e here-doc (`<<EOF`) via bracketed paste em `zsh` e `fish`; em outros shells copia para a área de transferência. | Bracketed paste / Cópia |

Os comandos só são enviados ao terminal local do DSH quando você clica explicitamente no botão.

## Limitações

- **Quantidade e tamanho**: Blocos acima de 14 linhas são recolhidos (`FOLD_THRESHOLD: 14`). O buffer de saída guarda até 400 linhas e 4.096 colunas (`MAX_COLS`), descartando as mais antigas.
- **Limites de chamadas**: Não se aplica. Sem APIs externas; usa apenas serviços locais do terminal DSH.
- **Login e permissões**: Sem conta ou chave, mas os comandos rodam localmente com as permissões do seu usuário de terminal.
- **Atualidade dos dados**: Não se aplica. Exibe saída em tempo real; o marcador **Executado** fica só em memória e zera ao reiniciar o DSH.
- **Recursos indisponíveis**: Outras linguagens (Python, JSON) e scripts `#!` não exibem botão de execução. Detecção de término funciona apenas em `zsh`, `bash` e `fish`. Colagem automática de `if`/`for`/here-doc funciona só em `zsh` e `fish` (demais shells usam cópia). Editores TUI em tela cheia devem ser usados no terminal à direita. Se outra janela ou celular estiver segurando a entrada, o comando é copiado.
- **Estado do serviço**: Depende de `conversation.chat.markdown.fence`, `sidebarRight`, `webTerminals` e de um marcador leve inserido uma vez em abas abertas pelo plug-in (`zsh`, `bash`, `fish`); revalidar após atualizações do DSH.
- **Custo**: Gratuito.
- **Privacidade e armazenamento**: Não envia nem grava nada fora da memória. Remove caracteres de controle além de `\n` e `\t` contra injeção de sequências de escape.
- **Região e idioma**: Sem restrições regionais. Rótulos, avisos e diálogos suportam os 9 idiomas do DSH.
- **Rede**: Não necessária (a menos que o comando executado acesse a rede).

## Desativar e remover

- Desativar: Desligue **Blocos de terminal** na página de plug-ins do DSH para voltar aos blocos comuns.
- Remover: Execute `./install.sh --remove` ou remova pela UI. Nenhum arquivo de configuração fica em disco.
