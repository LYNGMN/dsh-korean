# Reparo de chamadas de ferramentas

Corrige chamadas de ferramentas com argumentos ausentes ou incorretos antes da execução, orienta a IA sobre erros que não podem ser corrigidos e memoriza erros repetidos para evitá-los. Roda localmente sem conta, chave ou internet.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Reparo de chamadas de ferramentas** na página de plug-ins do DSH. Funciona com os padrões.
2. Feche completamente (⌘Q) e reabra o DSH para adicionar as regras ao prompt do sistema.
3. Converse normalmente. Erros corrigíveis (como omitir `description` em `bash`) são ajustados antes de rodar; erros não corrigíveis recebem orientação de ajuste.
4. Digite `/tool-repairs` para ver o histórico recente (ícone de chave inglesa no menu `/`).

## Regras enviadas à IA

| Regra | Função | Ferramentas |
|---|---|---|
| Escrever campos obrigatórios curtos antes de textos longos sem omiti-los | Inserida logo após a guia de `bash` no prompt do sistema. | Todas |
| `justification` não é descrição e só deve ser enviada com `sandbox_permissions` | No mesmo local. | `bash`, `run_code`, etc. |
| Mistakes made with these tools before; avoid them | Adiciona até 5 linhas ao iniciar para erros repetidos 2+ vezes em 14 dias. | Ferramentas afetadas |

## Recursos

| Ação | Detalhes | Ferramentas e comandos |
|---|---|---|
| Reparo prévio | Preenche `description` vazio com `[auto] início do comando` (60 chars), remove `justification` isolado, converte arrays/objetos em string JSON e remove campos extras. Comandos, caminhos e arquivos não são alterados. | Automático |
| Dicas de erro | Anexa campos obrigatórios, enviados, ausentes e inesperados com orientação de correção. | Automático |
| Aprendizado | Registra apenas nomes de ferramenta e campo e transforma repetições em regras na inicialização. | Automático |
| Ver histórico | Resume chamadas reparadas e falhas por ferramenta e erro, regras e hábitos do modelo. | `/tool-repairs` |
| Pedir correção | Gera um prompt para outra sessão ou pede ao agente atual para corrigir (valores mascarados como `<value>` e `<path>`). | `/tool-repairs prompt`, `/tool-repairs fix` |
| Limpar histórico | Apaga o histórico; regras aprendidas saem na próxima reinicialização. | `/tool-repairs reset` |

Nunca executa nem aprova ferramentas; apenas corrige argumentos e grava um arquivo de estatísticas.

## Limitações

- **Quantidade e tamanho**: Mantém os últimos 2.000 eventos e 100 esqueletos de erro; injeta até 5 regras aprendidas (`learnMaxRules`, 0–20).
- **Limites de chamadas**: Não se aplica. Sem chamadas externas.
- **Login e permissões**: Não se aplica. Sem conta ou chave.
- **Atualidade dos dados**: Regras aprendidas carregam ao abrir o DSH; novos erros valem no próximo início. `/tool-repairs` lê sob demanda.
- **Recursos indisponíveis**: Não inventa `file_path` ou `old_string` nem adivinha JSON quebrado. Prévias em streaming mostram a saída bruta até o fim da chamada.
- **Estado do serviço**: Usa `llm/stream` e schemas do DSH; revalidar após atualizações do DSH.
- **Custo**: Gratuito. Adiciona ~60 tokens em inglês e ~10 por regra aprendida; recria o cache KV na primeira requisição após alternar.
- **Privacidade e armazenamento**: Salva apenas nomes de ferramentas, campos e esqueletos mascarados em `~/.dsh/dsh-tool-arg-hints/stats.json` (permissão `600`). Nunca grava ou envia comandos, caminhos ou arquivos.
- **Região e idioma**: A saída de `/tool-repairs` e o menu seguem o idioma ativo do DSH; regras e dicas à IA vão em inglês.
- **Rede**: Não necessária; tudo ocorre localmente.

## Configurações

Padrões definidos em `cordis.patch.yml`:

| Chave | Padrão | Significado |
|---|---|---|
| `enabled` | `true` | `false` desativa o plug-in. |
| `repairArgs` | `true` | Repara argumentos antes de rodar. |
| `promptGuide` | `true` | Injeta regras no prompt do sistema. |
| `errorHints` | `true` | Anexa dicas a erros de argumentos. |
| `learn` | `true` | Registra erros repetidos. |
| `learnThreshold` | `2` | Ocorrências mínimas para virar regra (1–100). |
| `learnWindowDays` | `14` | Janela em dias (1–365). |
| `learnMaxRules` | `5` | Máximo de regras aprendidas (0–20). |

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins.
- Limpar só o histórico: `/tool-repairs reset`.
- Remover: `./install.sh --remove` ou **Remover**. Apague `~/.dsh/dsh-tool-arg-hints/` manualmente se desejar.
