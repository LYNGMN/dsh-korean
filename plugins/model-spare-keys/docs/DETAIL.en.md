# Model Spare Keys

Registers up to 4 spare API keys (slots 2–5) per model provider and automatically switches to the next usable key when the active key fails with auth (401/403), billing/quota (402), or rate-limit (429) errors before any output arrives. Leaves the main API key field untouched by redirecting lookups through `*_ACTIVE_KEY`.

Not an official DeepSeek plugin.

## How to use

1. Enable **Model Spare Keys** on the DSH Plugins page.
2. In **Settings → Models**, open `llm-deepseek` (`DEEPSEEK_API_KEY`) or any `llm-pi-ai` provider configured with `apiKeyEnv`, and save its main API key.
3. In the **Model spare keys** panel below the card, enter spare keys starting at Key 2 and click **Save keys**.
4. In chat, pick **Model keys** (`/model-keys`) from the `/` menu or run a command to inspect slots or switch manually.

Example commands:

- `/model-keys` — show slot status for all providers
- `/model-keys next deepseek-official` — switch to the next configured key
- `/model-keys sync deepseek-official` — return to key 1 (main)

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Automatic failover | Switches to the next usable key and retries the same request when a key fails before any output chunk. | `llm/stream` hook |
| Spare key panel | Stores spare keys (2–5) under Settings → Models and shows masked previews and the active slot. | Settings → Models → **Model spare keys** |
| Status inspection | Shows per-slot status (`active`, `ready`, `resting`) as text or JSON without revealing key values. | `/model-keys status [route]` / `/model-keys describe <route>` |
| Manual switch & reset | Advances to the next key or resets back to the first key while clearing rest timers. | `/model-keys next <route>` / `/model-keys sync <route>` |
| Switch log | Shows up to 50 recent failover decisions and whether redirection is active. | `/model-keys log [route]` |
| Save via command | Stores spare keys into known slots using `REF=value` lines. | `/model-keys set <REF=value>` |

Writes spare keys and active references (`*_ACTIVE_KEY`) to the DSH credential store without overwriting the main key field.

## Limitations

- **Quantity & size**: The UI panel supports 4 spare keys per provider (keys 2–5, 5 total including main; `spareSlots` accepts 1–9 in config). The in-memory switch log keeps up to 50 entries.
- **Rate limits**: No plugin-side limit, but keys hit by 429 rest for 60 seconds (`rateLimitCooldownMs: 60000`) and rejected or exhausted keys (401/402/403/insufficient funds) rest for 6 hours (`rejectedCooldownMs: 21600000`).
- **Login & permissions**: Only works with providers using a named `apiKeyEnv` (`llm-deepseek`, `llm-pi-ai`). Account/OAuth providers (such as `deepseek-account`) have no panel. Read-only credential stores cannot save keys.
- **Data freshness**: Provider discovery caches for up to 3 seconds (`DISCOVERY_TTL_MS: 3000`) and refreshes on settings/adapter events. Rest timers and switch logs live in memory only and reset on DSH restart.
- **Unsupported features**: Never switches once visible output (`text-delta`, `reasoning-delta`, `tool-call-start`, `tool-call-delta`) has streamed. Transport/timeout errors, context overflow, bad requests, and user aborts do not trigger failover. Multiple keys from the same billed account share one balance and will not bypass quota errors.
- **Service status**: Wraps DSH's `credentials.resolve` to supply the active key; verify behavior after DSH updates.
- **Cost**: Plugin is free; API usage and credits depend on your model provider accounts.
- **Privacy & storage**: Keys stay local in DSH's credential store (typically `~/.dsh/.credentials.yaml`, mode 600) and are never sent externally, logged, or exposed via `/model-keys describe` or `/api/dsh-model-key-failover/providers`.
- **Region & language**: No regional limits. Panels, `/` menu, and command messages support all 9 DSH display languages.
- **Network**: Managing keys and running `/model-keys` works locally; automatic failover occurs during live model requests requiring internet access.

## Settings

| Key | Default | Meaning |
|---|---|---|
| `spareSlots` | `4` | Number of spare key slots per provider (1–9) |
| `rateLimitCooldownMs` | `60000` | Rest duration after rate-limit errors (ms, 60s) |
| `rejectedCooldownMs` | `21600000` | Rest duration after auth/quota errors (ms, 6h) |
| `exclude` | `[]` | Provider routes excluded from failover |

## Disable & uninstall

- Temporarily disable: Toggle off **Model Spare Keys** on the DSH Plugins page; active key redirection stops and providers fall back to their main key.
- Uninstall: Run `./install.sh --remove` or remove from the Plugins page. Stored `*_API_KEY_2`–`_5` and `*_ACTIVE_KEY` entries remain in the credential store unless removed manually.
