# Comandos Antigravity

Traz nove comandos slash do Google Antigravity CLI 1.5.21 para o menu `/` da interface web do DeepSeek Harness (DSH) sob o prefixo `/agy-*`. Usa diretivas embutidas (`prompts.js`) e a rota local `POST /api/dsh-agy-commands/prepare`, sem precisar de conta ou CLI do Antigravity.

Não é um plug-in oficial de Antigravity ou da DeepSeek.

## Como usar

1. Ative **Comandos Antigravity** na página de plug-ins do DSH.
2. Digite `/` no compositor e escolha um item no grupo **Antigravity**, ou digite `/agy` + Espaço (que vira `/agy-` mantendo os 9 itens abertos) para filtrar.
3. Você também pode digitar `/agy <subcomando> <tarefa>` ou `/agy-boost <tarefa>` e pressionar Enter diretamente.
4. `/agy-plan` e `/agy-goal` rodam pelos comandos nativos `/plan` e `/goal` com a diretiva anexada; os outros sete colocam a mensagem com diretiva na fila da conversa (`session.prompt(..., 'queue')`).

Exemplos:

- `/agy-grill-me Definir o fluxo de login OAuth`
- `/agy-plan Refatorar o módulo de faturamento`
- `/agy-boost Corrigir condição de corrida na fila de workers`
- `/agy-review-agent`

## Recursos

| Ação | Detalhes | Comando |
|---|---|---|
| Plano | Entra no modo `/plan` com orientações de pesquisa, aprovação de plano, verificação e resumo (`off` ou vazio roda `/plan` padrão). | `/agy-plan [off\|mensagem]` |
| Meta | Entra no modo `/goal` com a diretiva de persistência até concluir (`pause`, `resume`, `clear` seguem o padrão). | `/agy-goal [<meta>\|clear\|edit <meta>\|pause\|resume]` |
| Entrevista | Faz perguntas uma por vez com resposta recomendada até alinhar requisitos (`ask_user_question`). | `/agy-grill-me [tarefa]` |
| Impulso | Escolhe entre execução solo ou delegação multiagente (`subagent`) com rodadas de verificação. | `/agy-boost <tarefa>` |
| Trabalho em equipe | Conduz entrevista prévia e coordena o fluxo Geral (`SPEC.md`, marcos e portões de teste/revisão; aceita `[skip-interview]`). | `/agy-teamwork [tarefa]` |
| Aprender | Propõe regras (`AGENTS.md`) ou skills (`~/.dsh/skills`) a partir de correções, aplicando após aprovação. | `/agy-learn [o que manter]` |
| Depurar | Anexa a marcação de pedido de ajuda de depuração à mensagem enviada. | `/agy-debug [problema]` |
| Agente de revisão | Inicia um `subagent` somente leitura que reporta achados `P1`–`P3` e veredito (experimental). | `/agy-review-agent [alvo]` |
| Agente profundo | Entrega a tarefa a um `subagent` instruído a comprovar tudo com evidência direta (experimental). | `/agy-deepagent <tarefa>` |

O plug-in não altera arquivos em disco nem faz chamadas externas; apenas transforma o comando em linha `/plan`/`/goal` ou mensagem na fila.

## Limitações

- **Quantidade e tamanho**: O texto de argumento (`args`) é limitado a 40.000 caracteres (`MAX_ARGS = 40000`, retornando `400 bad-request` se exceder). `/agy-teamwork` anexa cerca de 54.000 caracteres (~14.000 tokens). O DSH executa apenas um comando por linha.
- **Limites de chamadas**: Sem limite próprio do plug-in, mas `/agy-boost`, `/agy-teamwork`, `/agy-review-agent` e `/agy-deepagent` disparam subagentes e múltiplos turnos sujeitos aos limites do seu provedor LLM.
- **Login e permissões**: Não exige conta nem CLI do Antigravity. `/agy-plan` e `/agy-goal` exigem `/plan` e `/goal` no preset da sessão (presentes no `standard`).
- **Atualidade dos dados**: Diretivas embutidas estaticamente a partir do Google Antigravity CLI 1.5.21 em `prompts.js`.
- **Recursos indisponíveis**: Disponível apenas no menu `/` da **Web GUI** (não aparece em `headless`/CLI). Exclui comandos sem texto guia (`/schedule`, `/browser`, navegador por coordenadas, controle macOS, `/compact`, `/swarm`). Como subagentes no DSH têm profundidade 1, o chat principal atua como coordenador. `/agy-teamwork` inclui apenas o caminho Geral (`teamwork_orchestrator`), sem revisão de artigos, Lean 4, provas matemáticas ou otimização. Apenas `/agy-plan` e `/agy-goal` aceitam anexos.
- **Estado do serviço**: `/agy-review-agent` e `/agy-deepagent` são experimentais. Depende de `inputTriggers` e de `/plan`/`/goal`; revalidar após atualizações do DSH.
- **Custo**: Plug-in gratuito; comandos multiagentes podem consumir muitos tokens no provedor LLM.
- **Privacidade e armazenamento**: `index.js` não acessa disco nem rede e não salva dados. Durante a execução, `/agy-teamwork` aponta para `~/.dsh/scratch/teamwork/<run_id>/.agents/teamwork/` como pasta temporária; os prompts montados seguem para seu provedor LLM.
- **Região e idioma**: Sem restrições. Títulos, descrições e erros seguem os 9 idiomas do DSH, mas as diretivas enviadas à IA permanecem no inglês original do Antigravity.
- **Rede**: O menu e `POST /api/dsh-agy-commands/prepare` rodam localmente; enviar comandos para obter resposta da IA exige internet para o provedor LLM.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins do DSH.
- Remover: `./install.sh --remove` ou **Remover**; não deixa pasta de dados.
