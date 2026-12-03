# Korean Writing

Adds the `korean-natural-writing` skill to the DSH skill list. It writes and polishes Korean prose meant for readers, such as blog posts, work documents, social posts and email. It keeps the original meaning and tone and only trims translationese, filler modifiers and repetitive sentence patterns.

Not an official DeepSeek plugin.

## How to use

1. Installing the kit with `./install.sh` adds this plugin and turns it on. Quit DSH completely (⌘Q) and reopen it, and the skill appears in the skill list.
2. Ask in a chat, for example "make this read naturally" or "fix the translationese", and the agent reads and follows the skill.
3. To call it directly, type `/korean-natural-writing` in the input box and attach the text or file to polish.
4. You get only the polished text, without commentary. Ask for the reasons or a before-and-after comparison if you want them.

## What it does

| Feature | What it does | Where |
|---|---|---|
| Writing | Checks the topic, reader and tone; uses plain polite Korean unless told otherwise. | Chat request, `/korean-natural-writing` |
| Polishing | Keeps facts, numbers, dates, proper nouns, links, quotes and code as they are, and fixes long noun phrases, double passives, stock conclusions and English-style adverbs. Reverts edits that change the meaning. | Pasted text, text named in the chat, a given file |
| Examples and checks | Reads the bundled examples (`references/examples.md`) and check cases (`references/validation-cases.md`) when a call is unclear. | Inside the skill |
| Your own copy first | If you keep a skill with the same name in `~/.dsh/skills` or `~/.agents/skills`, DSH uses yours and this copy is not registered. Skills in a workspace's `.dsh/skills` or `.agents/skills` already take priority in DSH. | When DSH starts |

## Limitations

- **Quantity and size**: One skill (a 49-line body and three reference files). Calling it adds that text to the conversation context.
- **Rate limits**: The plugin sends no requests. Writing and polishing are done by the model you chose in DSH, so that model's rate limits apply.
- **Sign-in and permissions**: None for the plugin. Calling a model needs a DSH sign-in or a model API key. Editing files goes through DSH's file-write approval.
- **Data freshness**: The guidance was written from reference material checked on 2026-09-16. It does not follow changes to Korean spelling rules or dictionaries on its own.
- **Not supported**: It does not tell whether a human wrote a text and does not promise to pass AI detectors. It does not attach itself to spelling-only checks, general questions or code changes. The multi-pass precision mode for long documents is not included. It handles Korean text only.
- **Service status**: It relies on DSH's skill registration (`skills`), checked on DSH 0.2.2-rc.5. If DSH changes that feature the skill may not appear; DSH's log then shows a `[dsh-korean-writing]` warning.
- **Cost**: The plugin is free. Model usage for the writing follows the pricing of the model you use in DSH.
- **Privacy and storage**: The plugin stores and sends nothing. The text you ask to polish goes to the model DSH uses, like the rest of the conversation. For sensitive text, check that model provider's data policy first.
- **Region and language**: No regional limits. Korean text only, and the skill itself is written in Korean. The card and this page follow the DSH display language (9 languages).
- **Network**: The plugin works offline. DSH needs the internet only to call the model.

## Turning it off or removing it

- Turn off for now: switch off **Korean Writing** on the DSH plugins screen and restart DSH.
- Remove: `./install.sh --remove`, or remove it on the plugins screen.
