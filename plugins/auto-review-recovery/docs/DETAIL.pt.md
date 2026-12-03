# Recuperação de revisão automática

Reduz bloqueios de ferramentas quando a revisão automática (Auto review) do DSH falha por limite de taxa ou erro temporário. Envolve apenas fluxos de revisão automática (`purpose: 'auto-review'`), repete falhas transitórias e solicita aprovação manual se as tentativas se esgotarem.

Não é um plug-in oficial da DeepSeek.

## Como usar

1. Ative **Recuperação de revisão automática** na página de plug-ins do DSH.
2. Use uma sessão com **Auto review** ativado; funciona imediatamente com os padrões (`maxRetries: 3`, `initialDelayMs: 500`, `maxDelayMs: 8000`, `jitterRatio: 0.2`, `askOnFailure: true`, `reasonLanguage: 'auto'`).
3. Quando ocorrer `429`, `5xx` ou timeout antes de uma ferramenta, o plug-in aguarda e tenta novamente automaticamente.
4. Se todas as tentativas falharem, abre uma solicitação de aprovação manual em vez de bloquear a chamada. Se desejar, configure `fallback` em `cordis.patch.yml`.

## Recursos

| Ação | Detalhes | Hooks / Opções |
|---|---|---|
| Nova tentativa em falhas | Repete `RATE_LIMIT`, `SERVER`, `TIMEOUT`, `TRANSPORT`, `EMPTY_RESPONSE` e `HTTP_429`/`500`/`502`/`503`/`504` com backoff exponencial (início em 500 ms, máx. 8.000 ms, jitter `0.2`). | Hook `llm/stream` (`purpose: 'auto-review'`) |
| Buffer de fluxo | Acumula até 2.000 fragmentos ou 2 MiB por tentativa para não vazar saída parcial ao repetir. | Buffer `collect` |
| Modelo reserva | Com `fallback: { provider, model }`, alterna a partir da tentativa `fallbackAfter` (padrão `2`). | `fallback`, `fallbackAfter` |
| Aprovação manual | Converte `AUTO_REVIEW_FAILED` em `ask` com aviso localizado nos 9 idiomas do DSH. | Hook `tools/pre-execute` (`askOnFailure: true`) |
| Idioma do motivo | Com `reasonLanguage: 'auto'`, instrui escrever o `reason` de recusa no idioma ativo do DSH. | `reasonLanguage` |

Não grava nada em disco e nunca contorna recusas reais (`AUTO_REVIEW_DENIED`) nem retorna `allow` por conta própria.

## Limitações

- **Quantidade e tamanho**: Buffer máximo de 2.000 fragmentos (`MAX_COLLECT_CHUNKS`) ou 2 MiB (`2 * 1024 * 1024` bytes) por fluxo. O detalhe do erro no diálogo é limitado a 240 caracteres. Faixas válidas: `maxRetries` 0–10, `initialDelayMs` 10–60.000 ms, `maxDelayMs` `initialDelayMs`–120.000 ms, `jitterRatio` 0–1.
- **Limites de chamadas**: Não elimina limites da conta, mas reduz interrupções com novas tentativas e fallback manual. Não repete erros de autenticação, `quota`, tamanho de contexto ou cancelamento (`AbortError`/`ABORTED`).
- **Login e permissões**: Usa as credenciais do provedor configurado no DSH. Quando `askOnFailure` atua, uma pessoa precisa aprovar; execuções `headless` sem aprovador falham.
- **Atualidade dos dados**: Não se aplica. Sem cache; processa fluxos de revisão em tempo real.
- **Recursos indisponíveis**: Sem efeito com Auto review desligado ou em conversas comuns (`purpose !== 'auto-review'`). Recusas `AUTO_REVIEW_DENIED` permanecem bloqueadas. Não troca de modelo sem `fallback`; chamadas aprovadas pelo fallback executam sem revisão automática.
- **Estado do serviço**: Depende dos hooks `llm/stream`, `tools/pre-execute` e do código `AUTO_REVIEW_FAILED`; revalidar após atualizações do DSH.
- **Custo**: Plug-in gratuito; novas tentativas e chamadas `fallback` seguem a cobrança de tokens/requisições do provedor de modelos.
- **Privacidade e armazenamento**: Nada é gravado em disco. Por padrão, as tentativas ficam no mesmo provedor; ativar `fallback` envia a entrada da revisão ao provedor alternativo configurado.
- **Região e idioma**: Sem restrições. Os avisos suportam os 9 idiomas do DSH e `reasonLanguage: 'auto'` solicita o motivo no idioma ativo (inglês mantém o texto padrão).
- **Rede**: Exige internet para chamar o modelo de revisão. Sem rede, as tentativas se esgotam e passam para aprovação manual ou falham.

## Desativar e remover

- Desativar: desligue o cartão na página de plug-ins para restaurar imediatamente o comportamento padrão do DSH.
- Remover: `./install.sh --remove` ou **Remover**; não deixa pasta de dados.
