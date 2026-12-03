# Search

Connects 12 web search engines (Exa, Brave, Naver, Kakao Daum, You.com, Parallel, Keenable, Tavily, TinyFish, Jina, Firecrawl, and Bing) to DSH, adds **Auto search** (`auto`) trying engines in your chosen order, combined Korean search modes (`korea`, `korea-group`, `korea-seq`), a Search group in the `/` menu (`/search`, `/exa`, `/brave`), and a per-chat **Search** button.

Not an official Exa, Brave or DeepSeek plugin.

## How to use

1. Enable **Search** on the DSH Plugins page.
2. On this plugin's detail page, choose the default web search engine (`auto` by default), arrange **Automatic engine order**, and optionally enter API keys and **Results per search** per engine (applies from the next search without restarting).
3. Chat normally to search with the configured engine, or pick `/search`, `/exa`, or `/brave` in the `/` menu's **Search** group for a one-request override.
4. Click the **Search** button under the composer to pin one engine or turn search off for the current chat (resets to `auto` on restart). Typing `/search off` also takes the search tools away from this chat, `/search on` brings them back, and `/search` followed by a space and Enter tells you the current state.

Example commands:

- `/search ko Seoul weather` — search Naver and Kakao together (common results first)
- `/search naver 30 Seoul weather` — fetch up to 30 results from Naver for this request only
- `/search exa max Seoul weather` — search Exa with its maximum result count (100)
- `/exa Seoul weather` · `/brave 10 Seoul weather` — search Exa or Brave directly
- `/search off` · `/search on` — take the search tools away from this chat or bring them back (`/search`, a space and Enter shows the state)

## Capabilities

| Action | Details | Tools & Commands |
|---|---|---|
| Auto search | Tries checked engines in **Automatic engine order**, moving on after failures, empty results, or quota/rate-limit errors (402/429); skips key-required engines lacking keys. | `web_search` (`auto` default) / `/search auto` |
| 12 individual engines | Calls 6 keyless-capable engines (`you`, `parallel`, `keenable`, `tavily`, `firecrawl`, `bing`) and 6 key-required engines (`exa`, `brave`, `tinyfish`, `jina`, `naver`, `kakao`). | `engine_search`, `exa_search`, `brave_search` |
| Korea combined modes | Searches Naver + Kakao together with shared URLs first (`korea` / `ko`), grouped by engine (`korea-group` / `ko-group`), or sequential fallback (`korea-seq` / `ko-seq`). | `/search ko`, `/search ko-group`, `/search ko-seq` |
| `/` menu search lines | Specifies engine and optional count (`1`–`100` or `max`) for one prompt, folded into a `Search · engine` chip. | `/search`, `/exa`, `/brave` |
| Per-chat search switch | Pins an engine for `web_search` in one chat or disables search tools while keeping `web_fetch` available. | Composer **Search** button, `/search off`, `/search on`, `/search` (state) |

Sends search queries to the selected external search APIs and stores only order, per-engine counts, and API keys locally in DSH settings and the credential store.

## Limitations

- **Quantity & size**: Default is 10 results per search (`DEFAULT_COUNT: 10`); commands accept `1`–`100` or `max`, clamped to each engine's upper bound: 100 for Exa, Naver, Firecrawl, and keyed You.com; 50 for Kakao, Keenable, and keyless You.com; 20 for Brave, Tavily, Jina, and keyed Parallel; 10 for TinyFish, Bing, and keyless Parallel (fixed). Exa highlight snippets default to 400 chars (max 2,000). Command args cap at 4,000 chars (`MAX_ARGS`).
- **Rate limits**: Quotas vary by provider: You.com (100/day keyless, ~20,000 in 60 days keyed), Keenable (1,000/hour per IP keyless, 100,000/month keyed), Naver (25,000/day), Kakao (30,000/day), TinyFish (12,000/day, 30/min), Tavily (small daily keyless, 1,000 credits/month keyed), Firecrawl (small per-IP keyless, 1,000 credits/month / up to 500 searches keyed), Exa ($10/month ~1,400 searches), Brave ($5/month ~1,000 searches), Jina (10M free tokens ~1,000 searches), Parallel (light personal keyless, $5/month ~5,000 keyed), Bing (no fixed limit; frequent queries may be blocked or challenged). In `auto`, 402/429 (or keyless Firecrawl 403) rests that engine for 10 minutes (`QUOTA_COOLDOWN_MS`). Per-engine timeout is 20s (`timeoutMs`, 1s–60s) and total `auto` budget is 50s (`AUTO_BUDGET_MS`).
- **Login & permissions**: Exa, Brave, TinyFish, Jina, Naver (`NAVER_CLIENT_ID` + `NAVER_CLIENT_SECRET`), and Kakao (`KAKAO_REST_API_KEY`, REST API key only) require keys and are skipped in `auto` without them. You.com, Parallel, Keenable, Tavily, Firecrawl, and Bing work without keys. Read-only credential stores cannot save keys from the UI.
- **Data freshness**: Live web search results returned at query time by each external provider. Command count grants (`createCountGrants`) remain valid for 30 minutes (`COUNT_GRANT_MS`).
- **Unsupported features**: Search lines (`/search`, `/exa`, `/brave`) cannot include file attachments. Per-chat **Search** button selections live in memory only (resetting to `auto` on DSH restart) and do not apply if DSH's `web_search` uses another plugin's provider. Bing human-check/CAPTCHA pages fail as blocked rather than bypassing. Keyless Firecrawl may return 403 behind some VPNs or proxies. The `/search off` and `/search on` lines take no question, and an off chat is kept in memory only, so a DSH restart turns search back on.
- **Service status**: Free quotas and provider APIs may change without notice (Naver tries NAVER API HUB first and falls back to `openapi.naver.com` on 401/403 for legacy keys).
- **Cost**: Plugin is free; keyless and free-tier quotas cost nothing, while paid usage or extra per-result charges (e.g., Exa >10 results, keyed Parallel >10 results, Firecrawl 2 credits per 10 results, Jina token usage) bill to your provider accounts.
- **Privacy & storage**: Queries are sent to the selected external engines. API keys stay local in DSH's credential store (Exa and Brave also check `~/.dsh/exa-api-key`, `~/.dsh/brave-api-key`, and env vars), masked as `***` in errors and never exposed by `/api/dsh-search/*`. Order (`autoOrder`) and counts (`counts`) save to DSH profile settings; chat pins and cooldowns live in memory only.
- **Region & language**: No regional restrictions, though keyless Firecrawl and Bing behavior varies by IP/network. UI and command messages support all 9 DSH languages; Bing defaults to `ko-KR` market and `moderate` safe search.
- **Network**: Internet connection required to query external search engines; searches fail when offline.

## Settings

| Key | Default | Meaning |
|---|---|---|
| `autoOrder` | `exa, brave, you, parallel, keenable, tavily, tinyfish, jina, firecrawl, naver, kakao, bing` | Engine order and inclusion for `auto` |
| `count` / `counts` | `10` | Default results per engine (clamped to engine max) |
| `timeoutMs` | `20000` | Per-engine request timeout (ms, 1,000–60,000) |
| `bingMarket` | `'ko-KR'` | Bing `mkt` and `Accept-Language` |
| `safeSearch` | `'moderate'` | Safe search level for Brave and Bing (`off`, `moderate`, `strict`) |
| `exa.type` / `exa.snippetChars` | `'auto'` / `400` | Exa search type and highlight length (max 2,000) |

## Disable & uninstall

- Temporarily disable: Turn off **Search** on the DSH Plugins page; if `web.searchProvider` points to one of its engines, switch it under **Settings → Web search and fetch**.
- Uninstall: Run `./install.sh --remove` or remove from the Plugins page. Keys in the credential store or `~/.dsh/exa-api-key` / `~/.dsh/brave-api-key` remain until removed manually.
