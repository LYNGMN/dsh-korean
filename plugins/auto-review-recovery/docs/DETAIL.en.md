# Auto Review Recovery

Reduces blocked tool calls when DSH Auto review fails due to rate limits or transient errors. Wraps only Auto review model streams (`purpose: 'auto-review'`), retries transient failures with backoff, and falls back to manual user approval when retries are exhausted.

Not an official DeepSeek plugin.

## How to use

1. Enable **Auto Review Recovery** on the DSH Plugins page.
2. Use a session with DSH **Auto review** enabled; it works immediately with defaults (`maxRetries: 3`, `initialDelayMs: 500`, `maxDelayMs: 8000`, `jitterRatio: 0.2`, `askOnFailure: true`, `reasonLanguage: 'auto'`).
3. When a `429`, `5xx`, or timeout interrupts Auto review before a tool runs, the plugin automatically waits and retries.
4. If retries are exhausted, an explicit approval prompt appears instead of immediately blocking the call. Optionally configure `fallback` (`{ provider, model }`) or retry bounds in `cordis.patch.yml`.

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Transient failure retry | Retries `RATE_LIMIT`, `SERVER`, `TIMEOUT`, `TRANSPORT`, `EMPTY_RESPONSE`, and `HTTP_429`/`500`/`502`/`503`/`504` with exponential backoff (500 ms start, max 8,000 ms, jitter `0.2`). | `llm/stream` hook (`purpose: 'auto-review'`) |
| Stream buffering | Collects up to 2,000 chunks / 2 MiB before yielding so partial chunks never leak on retry. | `collect` buffer |
| Fallback model routing | Routes retries starting at attempt `fallbackAfter` (default `2`) to `fallback: { provider, model }` when configured. | `fallback`, `fallbackAfter` |
| Manual approval fallback | Converts `AUTO_REVIEW_FAILED` into an `ask` decision with localized `displayReason` across 9 languages. | `tools/pre-execute` hook (`askOnFailure: true`) |
| Deny reason language | Under `reasonLanguage: 'auto'`, appends an instruction to write deny `reason` text in DSH's active display language without changing JSON keys or risk rules. | `reasonLanguage` |

Stores nothing on disk and never overrides genuine risk denials (`AUTO_REVIEW_DENIED`) or returns `allow` on its own.

## Limitations

- **Quantity & size**: Buffers up to 2,000 chunks (`MAX_COLLECT_CHUNKS`) or 2 MiB (`2 * 1024 * 1024` bytes) per review stream. Error detail appended to the approval card is truncated to 240 characters. Valid ranges: `maxRetries` 0–10, `initialDelayMs` 10–60,000 ms, `maxDelayMs` `initialDelayMs`–120,000 ms, `jitterRatio` 0–1.
- **Rate limits**: Does not eliminate account rate limits; reduces tool interruptions via retries and manual approval fallback. Never retries auth/key errors, `quota`, `context window`/`length`, `prompt too long`, or `AbortError`/`ABORTED`.
- **Login & permissions**: Uses DSH's configured model provider credentials. When `askOnFailure` triggers, a human must click Approve; headless runs without an approver still fail.
- **Data freshness**: Not applicable. Caches nothing and wraps live Auto review streams in real time.
- **Unsupported features**: Inactive when Auto review is off or for regular chat streams (`purpose !== 'auto-review'`). Genuine `AUTO_REVIEW_DENIED` verdicts stay denied. Does not switch the reviewer model unless `fallback` is configured; calls approved via fallback run without automated review.
- **Service status**: Relies on DSH's `llm/stream`, `tools/pre-execute`, and `AUTO_REVIEW_FAILED` code; re-verify after DSH updates.
- **Cost**: Plugin is free; retries and `fallback` calls are billed by your model provider according to its API usage rates.
- **Privacy & storage**: Writes nothing to disk. Retries stay on the same provider/model by default; enabling `fallback` sends the review input (system prompt and session tool-call context) to the configured fallback provider.
- **Region & language**: No regional restrictions. Approval prompts support all 9 DSH languages; `reasonLanguage: 'auto'` instructs non-English sessions (`ko`, `zh`, `ja`, `es`, `fr`, `de`, `ru`, `pt`) to return deny reasons in that language (English keeps the stock prompt).
- **Network**: Requires internet access for Auto review model calls. When disconnected, `TRANSPORT`/`TIMEOUT` retries exhaust and fall back to manual approval or fail.

## Settings

Configured in `cordis.patch.yml`: `enabled` (`true`), `maxRetries` (`3`), `initialDelayMs` (`500`), `maxDelayMs` (`8000`), `jitterRatio` (`0.2`), `askOnFailure` (`true`), `fallback` (`null`), `fallbackAfter` (`2`), `reasonLanguage` (`'auto'`).

## Disable & uninstall

- Temporarily disable: Turn off this card on the DSH Plugins page to restore stock DSH behavior immediately.
- Uninstall: Run `./install.sh --remove` or click **Remove** on the Plugins page. Leaves no data folder behind.
