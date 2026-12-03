# Chaves reserva de modelo

Registra até 4 chaves de API reserva (slots 2–5) por provedor de modelo e troca automaticamente para a próxima chave disponível quando a atual falha por autenticação (401/403), saldo/cota (402) ou limite de taxa (429) antes de qualquer saída. O campo da chave principal permanece intacto via redirecionamento com `*_ACTIVE_KEY`.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Chaves reserva de modelo** na página de plug-ins do DSH.
2. Em **Configurações → Modelos**, abra `llm-deepseek` (`DEEPSEEK_API_KEY`) ou um provedor `llm-pi-ai` com `apiKeyEnv` e salve a chave principal.
3. No painel **Chaves reserva do modelo** abaixo do cartão, informe as chaves a partir da Chave 2 e clique em **Salvar chaves**.
4. No chat, escolha **Chaves de modelo** (`/model-keys`) no menu `/` ou digite o comando.

Exemplos de comandos:

- `/model-keys` — exibe o status de todos os provedores
- `/model-keys next deepseek-official` — avança para a próxima chave configurada
- `/model-keys sync deepseek-official` — volta para a chave 1 (principal)

## Recursos

| Ação | Detalhes | Ferramentas e comandos |
|---|---|---|
| Troca automática | Muda para a próxima chave utilizável e reenvia a solicitação se falhar antes da primeira saída visível. | Hook `llm/stream` |
| Painel de chaves | Salva chaves reserva (2–5) em Configurações → Modelos com máscara e indicação do slot ativo. | Configurações → Modelos → **Chaves reserva do modelo** |
| Consultar status | Mostra o status (`active`, `ready`, `resting`) em texto ou JSON sem revelar chaves. | `/model-keys status [route]` / `/model-keys describe <route>` |
| Troca manual | Passa para a próxima chave ou volta à primeira limpando as pausas. | `/model-keys next <route>` / `/model-keys sync <route>` |
| Histórico de trocas | Lista até 50 decisões recentes e indica se o redirecionamento está ativo. | `/model-keys log [route]` |
| Salvar por comando | Salva chaves em slots válidos com linhas `REF=valor`. | `/model-keys set <REF=valor>` |

Grava apenas os slots reserva e `*_ACTIVE_KEY` no cofre de credenciais do DSH, sem alterar o campo principal.

## Limitações

- **Quantidade e tamanho**: O painel suporta 4 chaves reserva por provedor (2–5; `spareSlots` aceita 1–9). O histórico em memória mantém até 50 registros.
- **Limites de chamadas**: Sem limite próprio; chaves com erro 429 descansam 60 s (`rateLimitCooldownMs: 60000`) e chaves recusadas ou sem saldo (401/402/403) descansam 6 h (`rejectedCooldownMs: 21600000`).
- **Login e permissões**: Apenas provedores com `apiKeyEnv` (`llm-deepseek`, `llm-pi-ai`). Provedores por conta/OAuth (como `deepseek-account`) não exibem painel. Cofres somente leitura não permitem salvar.
- **Atualidade dos dados**: O cache de provedores dura até 3 s (`DISCOVERY_TTL_MS: 3000`). Pausas e histórico ficam em memória e somem ao reiniciar o DSH.
- **Recursos indisponíveis**: Não troca após o início de saída visível (`text-delta`, `reasoning-delta`, `tool-call-start`, `tool-call-delta`). Erros de rede/tempo limite, excesso de contexto, requisições inválidas ou cancelamento não acionam troca. Chaves da mesma conta compartilham saldo.
- **Estado do serviço**: Envolve `credentials.resolve` do DSH; revalide após atualizações do DSH.
- **Custo**: Plug-in gratuito; custos de API dependem das contas dos provedores.
- **Privacidade e armazenamento**: Chaves ficam localmente no cofre do DSH (`~/.dsh/.credentials.yaml`, modo 600) e nunca são enviadas nem expostas em logs ou `/api/dsh-model-key-failover/providers`.
- **Região e idioma**: Sem restrições regionais. Painéis, menu `/` e mensagens suportam os 9 idiomas do DSH.
- **Rede**: A gestão local funciona offline; a troca automática atua em requisições online aos modelos.

## Configurações

| Chave | Padrão | Significado |
|---|---|---|
| `spareSlots` | `4` | Quantidade de slots reserva por provedor (1–9) |
| `rateLimitCooldownMs` | `60000` | Pausa após limite 429 (ms, 60 s) |
| `rejectedCooldownMs` | `21600000` | Pausa após recusa ou saldo esgotado (ms, 6 h) |
| `exclude` | `[]` | Rotas de provedores excluídas |

## Desativar e remover

- Desativar: Desligue **Chaves reserva de modelo** na página de plug-ins do DSH para interromper o redirecionamento.
- Remover: Execute `./install.sh --remove` ou remova pela UI. Entradas `*_API_KEY_2`–`_5` e `*_ACTIVE_KEY` permanecem no cofre até serem removidas manualmente.
