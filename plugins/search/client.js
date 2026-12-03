/**
 * Browser half of the Search bundle (@dsh-korean/search).
 *
 * It adds a card to the bundle's Plugins page:
 * - the automatic engine's order: which engines it uses and in what order,
 *   saved to this entry's settings (`autoOrder`, a volatile field read on every
 *   search);
 * - one row per engine with its country, its quota with and without a key, a
 *   password field per credential, Save and Clear buttons, and links to where
 *   the key is issued and to the pricing page.
 * Keys go through the Host credential service and are read on every search, so
 * no restart is needed. Key values are never shown again or logged.
 * In the composer it adds the `/` menu's Search group (`/search`, `/exa`,
 * `/brave`; picking `/search` lists the engines with their short quota), folds a
 * sent search line into a chip, and puts a search button beside the access
 * mode that picks the chat's engine (auto unless one is picked) or turns its
 * web search off; its icon alone turns search off and back on.
 */
window.__ModuleLoader__.load({
  id: '@dsh-korean/search',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'searchSettings'
    /** How long the card waits for the Host before it shows "still checking". */
    const READY_TIMEOUT_MS = 8000
    /** Retry delay while the Host reports no credential service yet. */
    const RETRY_DELAY_MS = 1500

    /**
     * Engines in the default order of the automatic engine, which is also the
     * order the key list uses. `mode`: 'optional' works without
     * a key, 'required' is skipped without one, 'none' takes no key. `country`
     * is where the company is based (ISO 3166 code); `keyLink` is where a key is
     * issued and `priceLink` the official pricing or quota page; `results` is
     * how many results one request returns (same numbers as RESULT_LIMITS in
     * search-core.js); `note` adds
     * one engine-specific line. Quotas and links checked 2026-11-17 against the
     * official pages.
     */
    /** Let a long `A·B·C` list wrap after a dot instead of moving as one word. */
    const breakAfterDots = (text) => text.replaceAll('·', '·\u200b')
    /** Text with `command` spans in a fixed-width face, like inline code in chat. */
    function rich(text) {
      return String(text).split('`').map((part, index) => (index % 2 === 1 ? h('code', { key: index, style: styles.code }, part) : part))
    }
    /**
     * Commands the card shows as examples, each with what it does. The command
     * stays the same in every language; the question is a sample.
     */
    const COMMAND_EXAMPLES = [
      ['example.ko', '/search ko 서울 날씨'],
      ['example.koGroup', '/search ko-group 서울 날씨'],
      ['example.koSeq', '/search ko-seq 서울 날씨'],
      ['example.count', '/search naver 30 서울 날씨'],
      ['example.max', '/search exa max 서울 날씨']
    ]
    /** Dictionary keys of the card's engine list, one line each. */
    const ENGINE_LIST_KEYS = ['engineKeyless', 'engineKeyed', 'engineCombined']
    const ENGINES = [
      { id: 'exa', costNote: true, country: 'US', name: 'Exa', note: true, mode: 'required', results: { max: 100, param: true }, refs: ['EXA_API_KEY'], keyLink: 'https://dashboard.exa.ai/api-keys', priceLink: 'https://exa.ai/pricing' },
      { id: 'brave', country: 'US', name: 'Brave', note: true, mode: 'required', results: { max: 20, param: true }, refs: ['BRAVE_API_KEY'], keyLink: 'https://api-dashboard.search.brave.com/register', priceLink: 'https://brave.com/search/api/' },
      { id: 'you', country: 'US', name: 'You.com', mode: 'optional', results: { max: 100, keylessMax: 50, param: true }, refs: ['YDC_API_KEY'], keyLink: 'https://you.com/platform', priceLink: 'https://you.com/plans' },
      { id: 'parallel', costNote: true, country: 'US', name: 'Parallel', mode: 'optional', results: { max: 20, keylessMax: 10, param: true, keylessParam: false }, refs: ['PARALLEL_API_KEY'], keyLink: 'https://platform.parallel.ai/', priceLink: 'https://parallel.ai/pricing' },
      { id: 'keenable', country: 'US', name: 'Keenable', mode: 'optional', results: { max: 50, param: true }, refs: ['KEENABLE_API_KEY'], keyLink: 'https://app.keenable.ai/console', priceLink: 'https://keenable.ai/pricing' },
      { id: 'tavily', country: 'IL', owner: true, name: 'Tavily', mode: 'optional', results: { max: 20, param: true }, refs: ['TAVILY_API_KEY'], keyLink: 'https://app.tavily.com', priceLink: 'https://www.tavily.com/pricing' },
      { id: 'tinyfish', country: 'US', name: 'TinyFish', mode: 'required', results: { max: 10, param: false }, refs: ['TINYFISH_API_KEY'], keyLink: 'https://agent.tinyfish.ai/api-keys', priceLink: 'https://www.tinyfish.ai/pricing' },
      { id: 'jina', costNote: true, country: 'DE', owner: true, name: 'Jina', mode: 'required', results: { max: 20, param: true }, refs: ['JINA_API_KEY'], keyLink: 'https://jina.ai/api-dashboard', priceLink: 'https://jina.ai/api-dashboard/pricing' },
      { id: 'firecrawl', costNote: true, country: 'US', name: 'Firecrawl', note: true, mode: 'optional', results: { max: 100, param: true }, refs: ['FIRECRAWL_API_KEY'], keyLink: 'https://www.firecrawl.dev/app/api-keys', priceLink: 'https://www.firecrawl.dev/pricing' },
      { id: 'naver', country: 'KR', name: 'Naver', note: true, mode: 'required', results: { max: 100, param: true }, refs: ['NAVER_CLIENT_ID', 'NAVER_CLIENT_SECRET'], keyLink: 'https://www.ncloud.com/product/applicationService/naverApiHub', priceLink: 'https://api.ncloud-docs.com/docs/naver-api-hub-search-webkr' },
      { id: 'kakao', country: 'KR', name: 'Kakao (Daum)', note: true, mode: 'required', results: { max: 50, param: true }, refs: ['KAKAO_REST_API_KEY'], keyLink: 'https://developers.kakao.com/console/app', priceLink: 'https://developers.kakao.com/docs/latest/ko/getting-started/quota' },
      { id: 'bing', country: 'US', name: 'Bing', mode: 'none', results: { max: 10, param: false }, refs: [], keyLink: '', priceLink: '' }
    ]
    const ALL_REFS = ENGINES.flatMap((engine) => engine.refs)
    const DEFAULT_ORDER = ENGINES.map((engine) => engine.id)
    /** Results per engine when the plugin page sets none; the server uses the same number. */
    const DEFAULT_COUNT = 10
    const ENGINE_BY_ID = new Map(ENGINES.map((engine) => [engine.id, engine]))
    /** This bundle's settings namespace: its entry id in cordis.patch.yml. */
    const SETTINGS_NS = 'search'

    const en = {
      title: 'Search',
      summary: 'Engine order and keys. A key raises the limit, and some engines need one.',
      engineKeyless: 'Engines without a key: You.com, Parallel, Keenable, Tavily, Firecrawl, Bing',
      engineKeyed: 'Engines that need a key: Exa, Brave, Naver, Kakao (Daum), TinyFish, Jina',
      engineCombined: 'Combined: Korea (Naver + Kakao), in three ways below',
      commandsTitle: 'Engine and count for one search',
      commandsHint: 'Type these in the chat. A count is 1 to 100; above an engine\'s maximum it takes the maximum.',
      'example.ko': 'Naver and Kakao together, pages both found first',
      'example.koGroup': 'Naver and Kakao together, listed engine by engine',
      'example.koSeq': 'Naver first, Kakao only when Naver fails or finds nothing',
      'example.count': '30 results, this search only',
      'example.max': 'as many as the engine gives, this search only',
      webTitle: 'Engine for web search',
      webHint: 'The engine the agent\'s `web_search` uses. It is the same setting as “Web search and fetch” in DSH settings, so a change on either page shows on the other.',
      webLabel: 'Web search engine',
      webDefault: 'DSH default',
      webMissing: '{id} (not registered now)',
      webSaving: 'Saving.',
      webSaved: 'Saved. Web search engine: {name}',
      webFailed: 'Could not save the web search engine. Try again.',
      webReadOnly: 'The profile fixes this setting, so it cannot be changed here.',
      webLoading: 'Reading the web search setting.',
      webUnavailable: 'This DSH version cannot change the web search engine here. Use “Web search and fetch” in DSH settings.',
      description: 'Choose which engines the automatic engine uses and in what order, and add an API key per engine. Leave a key empty to search without one on a small quota; a key raises the limit. Engines that need a sign-up are skipped by the automatic engine until you add a key. Keys are stored in the DSH credential store, never shown again, and apply from the next search.',
      checking: 'Checking which keys are set…',
      stillChecking: 'The key status is not available yet. Saving still works, and this line disappears once the status loads.',
      stateKeyed: 'Key set',
      statePartial: 'Partly set',
      stateKeyless: 'Keyless, small quota',
      stateNeeded: 'Key needed',
      stateNone: 'No key used',
      apiKey: 'API key',
      apiKeyOptional: 'API key (optional)',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'REST API key',
      storedKey: 'Saved key:',
      storedLabel: 'starts with {head} and ends with {tail}',
      storedHidden: 'hidden in full because it is short',
      storedElsewhere: 'set outside this page (environment or .env)',
      placeholder: 'Paste the key',
      placeholderOptional: 'Empty: search without a key',
      save: 'Save',
      saving: 'Saving…',
      clear: 'Clear',
      clearing: 'Clearing…',
      saved: 'Saved. It applies from the next search.',
      cleared: 'Cleared.',
      required: 'Enter a key first.',
      invalid: 'This key has characters a key cannot have. Please check it.',
      readOnly: 'This credential store is read-only; keys cannot be saved here.',
      failed: 'The key could not be saved.',
      clearFailed: 'The key could not be cleared.',
      getKey: 'Get a key',
      quotaFree: 'Without a key',
      quotaKeyed: 'With a free key',
      pricing: 'Pricing and limits',
      'free.naver': 'Not available',
      'keyed.naver': '25,000 a day (all Naver search APIs together)',
      'free.exa': 'Not available',
      'keyed.exa': '$10 in credits a month (about 1,400 searches)',
      'free.brave': 'Not available',
      'keyed.brave': '$5 in credits a month (about 1,000 searches)',
      'free.kakao': 'Not available',
      'keyed.kakao': '30,000 web searches a day',
      'free.you': '100 a day',
      'keyed.you': '$10 on sign-up + $90 after verifying, for 60 days (about 20,000)',
      'free.parallel': 'Light personal use (number not published)',
      'keyed.parallel': '$5 a month with a card on file (about 5,000)',
      'free.keenable': '1,000 an hour per IP',
      'keyed.keenable': '100,000 a month',
      'free.tavily': 'A little (number not published)',
      'keyed.tavily': '1,000 credits a month (1,000 basic searches)',
      'free.tinyfish': 'Not available',
      'keyed.tinyfish': '12,000 a day (30 a minute)',
      'free.jina': 'Not available',
      'keyed.jina': '10 million tokens on a new key (about 1,000)',
      'free.firecrawl': 'A little per IP (number not published)',
      'keyed.firecrawl': '1,000 credits a month (up to 500)',
      'free.bing': 'No set limit; frequent use can be blocked',
      'brief.optional': '{free} keyless · key: {keyed}',
      'brief.required': 'Key needed · {keyed}',
      'brief.keyed': 'Key set · {keyed}',
      'brief.none': 'No key · no set limit',
      'briefFree.you': '100/day',
      'briefFree.parallel': 'light use',
      'briefFree.keenable': '1,000/hour',
      'briefFree.tavily': 'a little',
      'briefFree.firecrawl': 'a little',
      'briefKeyed.naver': '25,000/day',
      'briefKeyed.exa': '~1,400/month',
      'briefKeyed.brave': '~1,000/month',
      'briefKeyed.kakao': '30,000/day',
      'briefKeyed.you': '~20,000 in 60 days',
      'briefKeyed.parallel': '~5,000/month',
      'briefKeyed.keenable': '100,000/month',
      'briefKeyed.tavily': '1,000/month',
      'briefKeyed.tinyfish': '12,000/day',
      'briefKeyed.jina': '~1,000 on sign-up',
      'briefKeyed.firecrawl': '500/month',
      'note.naver': 'New keys come from NAVER API HUB (NAVER Cloud) since 2026-07-31.',
      'note.exa': 'A key saved in `~/.dsh/exa-api-key` also works.',
      'note.brave': 'A key saved in `~/.dsh/brave-api-key` also works.',
      'note.firecrawl': 'Without a key it may be refused behind a VPN or proxy.',
      'note.kakao': 'In Kakao Developers, open your app → Platform keys and copy the "REST API key". The admin, JavaScript and native app keys do not work here.',
      'country.KR': 'Korea',
      'country.US': 'United States',
      'country.IL': 'Israel',
      'country.DE': 'Germany',
      'owner.tavily': 'acquired by Nebius, Netherlands',
      'owner.jina': 'acquired by Elastic',
      'signup.optional': 'Signing up for a key raises the limit',
      'signup.required': 'Needs a sign-up and a key',
      'signup.none': 'No sign-up',
      'pick.auto': 'Auto',
      'pick.autoDetail': 'Tries the engines in the order set on the plugin page',
      'pick.korea': 'Korea (Naver + Kakao)',
      'pick.koreaDetail': 'Searches Naver and Kakao together',
      'pick.koreaReady': 'Naver and Kakao together · uses the keys set',
      'pick.koreaNeedsKey': 'Needs a Naver or Kakao key',
      'pick.koreaGroup': 'Korea by engine',
      'pick.koreaGroupDetail': 'Naver and Kakao together, listed engine by engine',
      'pick.koreaSeq': 'Korea in turn',
      'pick.koreaSeqDetail': 'Naver first, then Kakao when Naver finds nothing',
      'pick.placeholder': 'Find an engine',
      'pick.empty': 'No engines',
      'pick.noResults': 'No matching engine',
      'group.auto': 'Automatic',
      'group.used': 'Used by auto, in order',
      'group.unused': 'Not used by auto',
      'group.engines': 'Engines',
      'menu.group': 'Search',
      'menu.search': 'Search',
      'menu.searchDetail': 'This request only, with auto or the engine you pick next',
      'menu.searchHint': '[engine] [max|count] <question>',
      'menu.single': 'This request only, with {title} only',
      'menu.singleHint': '[max|count] <question>',
      'menu.attachments': 'A search line cannot carry attachments. Remove them, or send the message without the search line.',
      'menu.failed': 'Could not prepare the search. Try again.',
      'menu.sendFailed': 'Could not send the search: {message}',
      'menu.turnOff': 'Search off',
      'menu.turnOffDetail': 'This chat only · the model stops seeing the search tools',
      'menu.turnOn': 'Search on',
      'menu.turnOnDetail': 'This chat only · back to the engine it had',
      'menu.switchHint': 'Press Enter to switch',
      'menu.switchNoQuestion': 'On and off take no question.',
      'notice.close': 'Close notice',
      'chip.label': 'Search · {title}',
      'chip.count': '{n} results',
      'chip.max': 'max',
      'toggle.on': 'Search',
      'toggle.off': 'Search',
      'toggle.label': 'Search · {engine}',
      'toggle.title': 'Web search engine for this chat',
      'toggle.menu': 'Web search for this chat',
      'toggle.offItem': 'Search off',
      'toggle.turnOff': 'Turn search off for this chat',
      'toggle.turnOn': 'Turn search back on for this chat',
      'toggle.offDetail': 'This chat only · reading a page you name still works',
      'toggle.loading': 'Reading the engines',
      'toggle.notPinnable': 'DSH web search uses another plugin\'s engine, so a pick here does not apply. Set the web search engine on this plugin\'s page.',
      'toggle.failed': 'Could not change search',
      orderTitle: 'Automatic engine order',
      orderHint: 'The automatic engine (`/search auto`) tries the checked engines from the top. An unchecked engine is left out of auto but can still be picked by name.',
      orderReset: 'Default order',
      orderSaved: 'Saved. It applies from the next search.',
      orderFailed: 'The order could not be saved.',
      orderLoading: 'Reading the order…',
      orderUnavailable: 'The order setting is not available yet. If the plugin was just updated, restart DSH.',
      orderReadOnly: 'The settings are read-only, so the order cannot be changed here.',
      orderEmpty: 'No engine is checked, so the automatic engine will not search.',
      moveUp: 'Move {name} up',
      moveDown: 'Move {name} down',
      moved: '{name} is now number {n}.',
      keysTitle: 'Keys and limits',
      countLabel: 'Results per search',
      countRangeHint: '1 to {max} · default {def}',
      countCutHint: '1 to {max} · default {def} (the API takes no count; extra results are cut)',
      countKeyless: 'up to {n} without a key',
      countKeylessFixed: 'fixed at {n} without a key',
      'countCost.parallel': 'With a key, more than 10 results add $1 per 1,000 searches.',
      'countCost.exa': 'Up to 10 results are in the base price; each further result costs $1 per 1,000.',
      'countCost.jina': 'Each search uses tokens (from 10,000).',
      'countCost.firecrawl': 'Every 10 results use 2 credits.',
      countRange: 'Enter a whole number from 1 to {max}.',
      countSaved: 'Saved: {n} results from the next search.',
      countFailed: 'The number could not be saved.'
    }

    const zh = {
      title: '搜索',
      summary: '引擎顺序与密钥。添加密钥可提升限额，部分引擎必须提供密钥。',
      engineKeyless: '免密钥引擎：You.com、Parallel、Keenable、Tavily、Firecrawl、Bing',
      engineKeyed: '需密钥引擎：Exa、Brave、Naver、Kakao (Daum)、TinyFish、Jina',
      engineCombined: '组合引擎：韩国（Naver + Kakao），以下三种方式',
      commandsTitle: '单次指定引擎与结果数',
      commandsHint: '在对话中输入如下命令。数量范围为 1–100；超过引擎上限时按该引擎最大值返回。',
      'example.ko': '同时搜索 Naver 与 Kakao，优先展示两者共同命中的页面',
      'example.koGroup': '同时搜索 Naver 与 Kakao，按引擎分组列出',
      'example.koSeq': '优先搜索 Naver，仅当 Naver 失败或无结果时改用 Kakao',
      'example.count': '仅本次搜索返回 30 条结果',
      'example.max': '仅本次搜索返回引擎允许的最大数量',
      webTitle: '网页搜索所用引擎',
      webHint: '智能体 `web_search` 使用的引擎。与 DSH 设置中的“网页搜索与抓取”为同一配置，任一处修改都会立即同步。',
      webLabel: '网页搜索引擎',
      webDefault: 'DSH 默认',
      webMissing: '{id}（当前未注册）',
      webSaving: '正在保存。',
      webSaved: '已保存。网页搜索引擎：{name}',
      webFailed: '无法保存网页搜索引擎，请重试。',
      webReadOnly: '配置文件锁定了此项设置，无法在此修改。',
      webLoading: '正在读取网页搜索设置。',
      webUnavailable: '当前 DSH 版本无法在此更改网页搜索引擎，请在 DSH 设置的“网页搜索与抓取”中修改。',
      description: '选择自动引擎使用的引擎及其先后顺序，并为各引擎填写 API 密钥。留空则以较低限额免密钥搜索；填入密钥可提升限额。需要注册的引擎在添加密钥前会被自动引擎跳过。密钥保存在 DSH 凭据存储中，不会再次明文显示，下次搜索即生效。',
      checking: '正在检查密钥配置状态…',
      stillChecking: '暂未获取到密钥状态。保存功能仍可正常使用，状态加载完成后此提示会自动消失。',
      stateKeyed: '已配置密钥',
      statePartial: '部分配置',
      stateKeyless: '免密钥（低限额）',
      stateNeeded: '需要密钥',
      stateNone: '无需密钥',
      apiKey: 'API 密钥',
      apiKeyOptional: 'API 密钥（可选）',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'REST API 密钥',
      storedKey: '已保存密钥：',
      storedLabel: '以 {head} 开头、{tail} 结尾',
      storedHidden: '因长度较短已全部隐藏',
      storedElsewhere: '在页面外配置（环境变量或 .env）',
      placeholder: '粘贴密钥',
      placeholderOptional: '留空：免密钥搜索',
      save: '保存',
      saving: '正在保存…',
      clear: '清除',
      clearing: '正在清除…',
      saved: '已保存，下次搜索生效。',
      cleared: '已清除。',
      required: '请先输入密钥。',
      invalid: '密钥包含无效字符，请检查后重试。',
      readOnly: '此凭据存储为只读状态，无法在此保存密钥。',
      failed: '无法保存密钥。',
      clearFailed: '无法清除密钥。',
      getKey: '获取密钥',
      quotaFree: '无密钥',
      quotaKeyed: '免费密钥',
      pricing: '价格与限额',
      'free.naver': '不可用',
      'keyed.naver': '每天 25,000 次（Naver 搜索 API 合计）',
      'free.exa': '不可用',
      'keyed.exa': '每月 $10 额度（约 1,400 次搜索）',
      'free.brave': '不可用',
      'keyed.brave': '每月 $5 额度（约 1,000 次搜索）',
      'free.kakao': '不可用',
      'keyed.kakao': '每天 30,000 次网页搜索',
      'free.you': '每天 100 次',
      'keyed.you': '注册送 $10 + 验证后送 $90（60 天有效，约 20,000 次）',
      'free.parallel': '轻量个人使用（未公开具体数值）',
      'keyed.parallel': '绑卡每月 $5（约 5,000 次）',
      'free.keenable': '每 IP 每小时 1,000 次',
      'keyed.keenable': '每月 100,000 次',
      'free.tavily': '少量可用（未公开具体数值）',
      'keyed.tavily': '每月 1,000 额度（1,000 次基础搜索）',
      'free.tinyfish': '不可用',
      'keyed.tinyfish': '每天 12,000 次（每分钟 30 次）',
      'free.jina': '不可用',
      'keyed.jina': '新密钥赠送 1,000 万 Token（约 1,000 次）',
      'free.firecrawl': '每 IP 少量可用（未公开具体数值）',
      'keyed.firecrawl': '每月 1,000 额度（最多 500 次）',
      'free.bing': '无固定限额；频繁请求可能被拦截',
      'brief.optional': '无密钥 {free} · 有密钥 {keyed}',
      'brief.required': '需密钥 · {keyed}',
      'brief.keyed': '已配密钥 · {keyed}',
      'brief.none': '无密钥 · 无固定限额',
      'briefFree.you': '100次/天',
      'briefFree.parallel': '轻量使用',
      'briefFree.keenable': '1,000次/小时',
      'briefFree.tavily': '少量',
      'briefFree.firecrawl': '少量',
      'briefKeyed.naver': '25,000次/天',
      'briefKeyed.exa': '约1,400次/月',
      'briefKeyed.brave': '约1,000次/月',
      'briefKeyed.kakao': '30,000次/天',
      'briefKeyed.you': '60天约20,000次',
      'briefKeyed.parallel': '约5,000次/月',
      'briefKeyed.keenable': '100,000次/月',
      'briefKeyed.tavily': '1,000次/月',
      'briefKeyed.tinyfish': '12,000次/天',
      'briefKeyed.jina': '注册约1,000次',
      'briefKeyed.firecrawl': '500次/月',
      'note.naver': '自 2026-07-31 起新密钥需在 NAVER API HUB（NAVER Cloud）申请。',
      'note.exa': '保存在 `~/.dsh/exa-api-key` 中的密钥同样有效。',
      'note.brave': '保存在 `~/.dsh/brave-api-key` 中的密钥同样有效。',
      'note.firecrawl': '无密钥时在 VPN 或代理环境下可能被拒绝访问。',
      'note.kakao': '在 Kakao Developers 打开应用 → Platform keys，复制“REST API key”；Admin、JavaScript 和原生应用密钥不可用。',
      'country.KR': '韩国',
      'country.US': '美国',
      'country.IL': '以色列',
      'country.DE': '德国',
      'owner.tavily': '被荷兰 Nebius 收购',
      'owner.jina': '被 Elastic 收购',
      'signup.optional': '注册并填入密钥可提高限额',
      'signup.required': '需注册并填写密钥',
      'signup.none': '无需注册',
      'pick.auto': '自动',
      'pick.autoDetail': '按搜索插件页设定的顺序依次尝试各引擎',
      'pick.korea': '韩国（Naver + Kakao）',
      'pick.koreaDetail': '同时搜索 Naver 与 Kakao',
      'pick.koreaReady': '同时搜索 Naver 与 Kakao · 使用已设密钥',
      'pick.koreaNeedsKey': '需要 Naver 或 Kakao 密钥',
      'pick.koreaGroup': '韩国（按引擎分组）',
      'pick.koreaGroupDetail': '同时搜索 Naver 与 Kakao 并按引擎分组',
      'pick.koreaSeq': '韩国（依次尝试）',
      'pick.koreaSeqDetail': '先搜 Naver，无结果时改用 Kakao',
      'pick.placeholder': '查找引擎',
      'pick.empty': '没有引擎',
      'pick.noResults': '没有匹配的引擎',
      'group.auto': '自动',
      'group.used': '自动模式启用中（按顺序）',
      'group.unused': '未加入自动模式',
      'group.engines': '引擎',
      'menu.group': '搜索',
      'menu.search': '搜索',
      'menu.searchDetail': '仅本次请求，使用自动或随后选择的引擎',
      'menu.searchHint': '[引擎] [max|数量] <问题>',
      'menu.single': '仅本次请求，只用 {title}',
      'menu.singleHint': '[max|数量] <问题>',
      'menu.attachments': '搜索命令不能携带附件。请移除附件，或不带搜索命令直接发送。',
      'menu.failed': '无法准备搜索请求，请重试。',
      'menu.sendFailed': '无法发送搜索：{message}',
      'menu.turnOff': '关闭搜索',
      'menu.turnOffDetail': '仅限此对话 · 模型将看不到搜索工具',
      'menu.turnOn': '开启搜索',
      'menu.turnOnDetail': '仅限此对话 · 恢复之前使用的引擎',
      'menu.switchHint': '按 Enter 切换',
      'menu.switchNoQuestion': '开关搜索时不能附带问题。',
      'notice.close': '关闭提示',
      'chip.label': '搜索 · {title}',
      'chip.count': '{n} 条',
      'chip.max': '最大',
      'toggle.on': '搜索',
      'toggle.off': '搜索',
      'toggle.label': '搜索 · {engine}',
      'toggle.title': '此对话使用的网页搜索引擎',
      'toggle.menu': '此对话的网页搜索',
      'toggle.offItem': '关闭搜索',
      'toggle.turnOff': '关闭此对话的搜索',
      'toggle.turnOn': '重新开启此对话的搜索',
      'toggle.offDetail': '仅限此对话 · 直接读取指定网页仍然可用',
      'toggle.loading': '正在读取引擎',
      'toggle.notPinnable': 'DSH 网页搜索正在使用其他插件的引擎，此处选择不会生效。请在本插件页更改网页搜索引擎。',
      'toggle.failed': '无法更改搜索设置',
      orderTitle: '自动引擎顺序',
      orderHint: '自动引擎（`/search auto`）按上方勾选顺序从上到下依次尝试。未勾选的引擎不参与自动模式，但仍可按名称单独指定。',
      orderReset: '恢复默认顺序',
      orderSaved: '已保存，下次搜索生效。',
      orderFailed: '无法保存顺序。',
      orderLoading: '正在读取顺序…',
      orderUnavailable: '暂无法读取顺序设置。如果刚更新插件，请重启 DSH。',
      orderReadOnly: '设置处于只读状态，无法在此修改顺序。',
      orderEmpty: '未勾选任何引擎，自动引擎将不会执行搜索。',
      moveUp: '上移 {name}',
      moveDown: '下移 {name}',
      moved: '{name} 已移至第 {n} 位。',
      keysTitle: '密钥与限额',
      countLabel: '每次搜索结果数',
      countRangeHint: '1 至 {max} · 默认 {def}',
      countCutHint: '1 至 {max} · 默认 {def}（该 API 不支持数量参数，返回后截取）',
      countKeyless: '无密钥最多 {n} 条',
      countKeylessFixed: '无密钥固定 {n} 条',
      'countCost.parallel': '使用密钥时超出 10 条的部分每 1,000 次搜索加收 $1。',
      'countCost.exa': '10 条以内计入基础价，超出部分每 1,000 条加收 $1。',
      'countCost.jina': '每次搜索消耗 Token（1 万 Token 起）。',
      'countCost.firecrawl': '每 10 条结果消耗 2 额度。',
      countRange: '请输入 1 到 {max} 之间的整数。',
      countSaved: '已保存：下次搜索起返回 {n} 条结果。',
      countFailed: '无法保存结果数量。'
    }

    const ja = {
      title: '検索',
      summary: 'エンジンの順序とキーです。キーを入れると上限が増え、キーが必須のエンジンもあります。',
      engineKeyless: 'キー不要エンジン：You.com・Parallel・Keenable・Tavily・Firecrawl・Bing',
      engineKeyed: 'キー必須エンジン：Exa・Brave・Naver・Kakao (Daum)・TinyFish・Jina',
      engineCombined: '複合エンジン：韓国（Naver + Kakao）、以下の 3 方式',
      commandsTitle: '今回だけエンジン・件数を指定',
      commandsHint: 'チャットで次のように入力します。件数は 1〜100 で、各エンジンの上限を超える場合は最大値になります。',
      'example.ko': 'Naver と Kakao を同時検索し、両方で見つかった結果を優先表示',
      'example.koGroup': 'Naver と Kakao を同時検索し、エンジン別にまとめて表示',
      'example.koSeq': 'まず Naver で検索し、失敗または結果なし時のみ Kakao を使用',
      'example.count': '今回のみ 30 件取得',
      'example.max': '今回のみエンジンが返す最大件数を取得',
      webTitle: 'Web 検索に使うエンジン',
      webHint: 'エージェントの `web_search` が使うエンジンです。DSH 設定の「Web 検索と取得」と同じ値なので、どちらで変えても同期されます。',
      webLabel: 'Web 検索エンジン',
      webDefault: 'DSH デフォルト',
      webMissing: '{id}（現在未登録）',
      webSaving: '保存しています。',
      webSaved: '保存しました。Web 検索エンジン：{name}',
      webFailed: 'Web 検索エンジンを保存できませんでした。やり直してください。',
      webReadOnly: 'プロファイルがこの設定を固定しているため変更できません。',
      webLoading: 'Web 検索設定を読み込んでいます。',
      webUnavailable: 'この DSH バージョンでは変更できません。DSH 設定の「Web 検索と取得」から変更してください。',
      description: '自動エンジンが使うエンジンと順序を選び、各エンジンの API キーを設定できます。空欄ならキーなしの少ない上限で検索し、キーを入れると上限が増えます。登録必須のエンジンはキーを入れるまで自動エンジンがスキップします。キーは DSH 資格情報ストアに保存され、再表示されず次の検索から適用されます。',
      checking: 'キー設定状況を確認中…',
      stillChecking: 'キー状態をまだ取得できていません。保存はそのまま行え、読み込み完了後にこの表示は消えます。',
      stateKeyed: 'キー設定済み',
      statePartial: '一部設定済み',
      stateKeyless: 'キーなし（小上限）',
      stateNeeded: 'キー必要',
      stateNone: 'キー不要',
      apiKey: 'API キー',
      apiKeyOptional: 'API キー（任意）',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'REST API キー',
      storedKey: '保存済みキー：',
      storedLabel: '{head} で始まり {tail} で終わる',
      storedHidden: '短いため全体を非表示',
      storedElsewhere: 'このページ外（環境変数または .env）で設定済み',
      placeholder: 'キーを貼り付け',
      placeholderOptional: '空欄：キーなしで検索',
      save: '保存',
      saving: '保存中…',
      clear: '消去',
      clearing: '消去中…',
      saved: '保存しました。次の検索から適用されます。',
      cleared: '消去しました。',
      required: '先にキーを入力してください。',
      invalid: 'キーに使えない文字が含まれています。確認してください。',
      readOnly: '資格情報ストアが読み取り専用のため保存できません。',
      failed: 'キーを保存できませんでした。',
      clearFailed: 'キーを消去できませんでした。',
      getKey: 'キーを取得',
      quotaFree: 'キーなし',
      quotaKeyed: '無料キーあり',
      pricing: '料金と上限',
      'free.naver': '利用不可',
      'keyed.naver': '1 日 25,000 回（Naver 検索 API 合計）',
      'free.exa': '利用不可',
      'keyed.exa': '月 $10 クレジット（約 1,400 回）',
      'free.brave': '利用不可',
      'keyed.brave': '月 $5 クレジット（約 1,000 回）',
      'free.kakao': '利用不可',
      'keyed.kakao': '1 日 30,000 回の Web 検索',
      'free.you': '1 日 100 回',
      'keyed.you': '登録時 $10 + 認証後 $90（60 日間、約 20,000 回）',
      'free.parallel': '個人向け少量（数値非公開）',
      'keyed.parallel': 'カード登録で月 $5（約 5,000 回）',
      'free.keenable': 'IP ごとに 1 時間 1,000 回',
      'keyed.keenable': '月 100,000 回',
      'free.tavily': '少量（数値非公開）',
      'keyed.tavily': '月 1,000 クレジット（基本検索 1,000 回）',
      'free.tinyfish': '利用不可',
      'keyed.tinyfish': '1 日 12,000 回（毎分 30 回）',
      'free.jina': '利用不可',
      'keyed.jina': '新規キーで 1,000 万トークン（約 1,000 回）',
      'free.firecrawl': 'IP ごとに少量（数値非公開）',
      'keyed.firecrawl': '月 1,000 クレジット（最大 500 回）',
      'free.bing': '固定上限なし（高頻度アクセスは制限される場合あり）',
      'brief.optional': 'キーなし {free} ・ キーあり {keyed}',
      'brief.required': 'キー必要 ・ {keyed}',
      'brief.keyed': 'キー設定済み ・ {keyed}',
      'brief.none': 'キー不要 ・ 上限なし',
      'briefFree.you': '100回/日',
      'briefFree.parallel': '少量',
      'briefFree.keenable': '1,000回/時',
      'briefFree.tavily': '少量',
      'briefFree.firecrawl': '少量',
      'briefKeyed.naver': '25,000回/日',
      'briefKeyed.exa': '約1,400回/月',
      'briefKeyed.brave': '約1,000回/月',
      'briefKeyed.kakao': '30,000回/日',
      'briefKeyed.you': '60日で約20,000回',
      'briefKeyed.parallel': '約5,000回/月',
      'briefKeyed.keenable': '100,000回/月',
      'briefKeyed.tavily': '1,000回/月',
      'briefKeyed.tinyfish': '12,000回/日',
      'briefKeyed.jina': '登録時約1,000回',
      'briefKeyed.firecrawl': '500回/月',
      'note.naver': '2026-07-31 以降の新規キーは NAVER API HUB（NAVER Cloud）で発行します。',
      'note.exa': '`~/.dsh/exa-api-key` に保存したキーも使えます。',
      'note.brave': '`~/.dsh/brave-api-key` に保存したキーも使えます。',
      'note.firecrawl': 'キーなしでは VPN やプロキシ経由で拒否される場合があります。',
      'note.kakao': 'Kakao Developers でアプリ → Platform keys を開き「REST API key」をコピーしてください。Admin・JavaScript・ネイティブキーは使えません。',
      'country.KR': '韓国',
      'country.US': '米国',
      'country.IL': 'イスラエル',
      'country.DE': 'ドイツ',
      'owner.tavily': 'オランダ Nebius 傘下',
      'owner.jina': 'Elastic 傘下',
      'signup.optional': '登録してキーを入れると上限が増えます',
      'signup.required': '登録とキーが必要です',
      'signup.none': '登録不要',
      'pick.auto': '自動',
      'pick.autoDetail': '検索プラグインページで設定した順にエンジンを試します',
      'pick.korea': '韓国（Naver + Kakao）',
      'pick.koreaDetail': 'Naver と Kakao を同時検索',
      'pick.koreaReady': 'Naver と Kakao を同時検索 ・ 設定済みキー使用',
      'pick.koreaNeedsKey': 'Naver または Kakao のキーが必要',
      'pick.koreaGroup': '韓国（エンジン別）',
      'pick.koreaGroupDetail': 'Naver と Kakao を同時検索しエンジン別に表示',
      'pick.koreaSeq': '韓国（順番）',
      'pick.koreaSeqDetail': 'まず Naver、見つからないときのみ Kakao',
      'pick.placeholder': 'エンジンを検索',
      'pick.empty': 'エンジンなし',
      'pick.noResults': '一致するエンジンがありません',
      'group.auto': '自動',
      'group.used': '自動モードで使用（上から順）',
      'group.unused': '自動モードでは未使用',
      'group.engines': 'エンジン',
      'menu.group': '検索',
      'menu.search': '検索',
      'menu.searchDetail': '今回のみ、自動または次に選ぶエンジンで検索',
      'menu.searchHint': '[エンジン] [max|件数] <質問>',
      'menu.single': '今回のみ、{title} のみで検索',
      'menu.singleHint': '[max|件数] <質問>',
      'menu.attachments': '検索コマンドにファイルは添付できません。添付を外すか検索コマンドなしで送信してください。',
      'menu.failed': '検索を準備できませんでした。やり直してください。',
      'menu.sendFailed': '検索を送信できませんでした：{message}',
      'menu.turnOff': '検索をオフ',
      'menu.turnOffDetail': 'このチャットのみ · モデルから検索ツールが見えなくなります',
      'menu.turnOn': '検索をオン',
      'menu.turnOnDetail': 'このチャットのみ · 前に使っていたエンジンに戻ります',
      'menu.switchHint': 'Enter で切り替え',
      'menu.switchNoQuestion': 'オン・オフには質問を付けられません。',
      'notice.close': 'お知らせを閉じる',
      'chip.label': '検索 · {title}',
      'chip.count': '{n} 件',
      'chip.max': '最大',
      'toggle.on': '検索',
      'toggle.off': '検索',
      'toggle.label': '検索 · {engine}',
      'toggle.title': 'この会話の Web 検索エンジン',
      'toggle.menu': 'この会話の Web 検索',
      'toggle.offItem': '検索オフ',
      'toggle.turnOff': 'この会話の検索をオフにする',
      'toggle.turnOn': 'この会話の検索をオンに戻す',
      'toggle.offDetail': 'この会話のみ ・ 指定 URL の閲覧はそのまま動作します',
      'toggle.loading': 'エンジンを読み込み中',
      'toggle.notPinnable': 'DSH の Web 検索が別プラグインのエンジンを使っているためここでの選択は適用されません。このプラグイン画面で変更してください。',
      'toggle.failed': '検索を切り替えられませんでした',
      orderTitle: '自動エンジンの順序',
      orderHint: '自動エンジン（`/search auto`）はチェック済みのエンジンを上から順に試します。外したエンジンは自動から外れますが、名前指定では使えます。',
      orderReset: '初期順序に戻す',
      orderSaved: '保存しました。次の検索から適用されます。',
      orderFailed: '順序を保存できませんでした。',
      orderLoading: '順序を読み込み中…',
      orderUnavailable: '順序設定をまだ読み込めません。更新直後の場合は DSH を再起動してください。',
      orderReadOnly: '設定が読み取り専用のため変更できません。',
      orderEmpty: 'チェックされたエンジンがないため自動エンジンは検索しません。',
      moveUp: '{name} を上へ',
      moveDown: '{name} を下へ',
      moved: '{name} を {n} 番目に移動しました。',
      keysTitle: 'キーと上限',
      countLabel: '1 回あたりの取得件数',
      countRangeHint: '1〜{max} ・ 既定 {def}',
      countCutHint: '1〜{max} ・ 既定 {def}（API に件数指定がないため取得後に切り詰め）',
      countKeyless: 'キーなしは最大 {n} 件',
      countKeylessFixed: 'キーなしは {n} 件固定',
      'countCost.parallel': 'キー利用時、10 件を超えると 1,000 検索あたり $1 追加されます。',
      'countCost.exa': '10 件までは基本料金に含まれ、超過分は 1,000 件ごとに $1 かかります。',
      'countCost.jina': '検索ごとにトークンを消費します（10,000 トークンから）。',
      'countCost.firecrawl': '結果 10 件ごとに 2 クレジット消費します。',
      countRange: '1 から {max} までの整数を入力してください。',
      countSaved: '保存しました。次の検索から {n} 件取得します。',
      countFailed: '件数を保存できませんでした。'
    }

    const es = {
      title: 'Búsqueda',
      summary: 'Orden de motores y claves. Una clave amplía el límite y algunos motores la requieren.',
      engineKeyless: 'Sin clave: You.com, Parallel, Keenable, Tavily, Firecrawl, Bing',
      engineKeyed: 'Requieren clave: Exa, Brave, Naver, Kakao (Daum), TinyFish, Jina',
      engineCombined: 'Combinados: Corea (Naver + Kakao), de tres formas abajo',
      commandsTitle: 'Motor y cantidad para una búsqueda',
      commandsHint: 'Escríbelos en el chat. La cantidad va de 1 a 100; si supera el máximo del motor, usa su máximo.',
      'example.ko': 'Naver y Kakao juntos; primero resultados hallados por ambos',
      'example.koGroup': 'Naver y Kakao juntos, listados por motor',
      'example.koSeq': 'Naver primero; Kakao solo si Naver falla o no halla nada',
      'example.count': '30 resultados, solo esta búsqueda',
      'example.max': 'el máximo del motor, solo esta búsqueda',
      webTitle: 'Motor para búsqueda web',
      webHint: 'El motor que usa `web_search`. Es el mismo ajuste que “Búsqueda web y obtención” en DSH.',
      webLabel: 'Motor de búsqueda web',
      webDefault: 'Predeterminado de DSH',
      webMissing: '{id} (no registrado ahora)',
      webSaving: 'Guardando.',
      webSaved: 'Guardado. Motor web: {name}',
      webFailed: 'No se pudo guardar el motor de búsqueda web.',
      webReadOnly: 'El perfil fija este ajuste y no puede cambiarse aquí.',
      webLoading: 'Leyendo ajuste de búsqueda web.',
      webUnavailable: 'Esta versión de DSH no permite cambiarlo aquí. Usa los ajustes de DSH.',
      description: 'Elige qué motores usa el modo automático y en qué orden, y añade claves API. Sin clave se usa una cuota menor; las claves amplían el límite y se guardan en el almacén de credenciales de DSH.',
      checking: 'Comprobando claves guardadas…',
      stillChecking: 'Estado de claves aún no disponible. Guardar sigue funcionando.',
      stateKeyed: 'Clave guardada',
      statePartial: 'Parcial',
      stateKeyless: 'Sin clave, cuota baja',
      stateNeeded: 'Requiere clave',
      stateNone: 'Sin clave',
      apiKey: 'Clave API',
      apiKeyOptional: 'Clave API (opcional)',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'Clave REST API',
      storedKey: 'Clave guardada:',
      storedLabel: 'empieza por {head} y termina en {tail}',
      storedHidden: 'oculta por ser corta',
      storedElsewhere: 'configurada fuera (entorno o .env)',
      placeholder: 'Pega la clave',
      placeholderOptional: 'Vacío: buscar sin clave',
      save: 'Guardar',
      saving: 'Guardando…',
      clear: 'Borrar',
      clearing: 'Borrando…',
      saved: 'Guardado. Aplica en la próxima búsqueda.',
      cleared: 'Borrado.',
      required: 'Introduce primero una clave.',
      invalid: 'La clave contiene caracteres no válidos.',
      readOnly: 'El almacén de credenciales es de solo lectura aquí.',
      failed: 'No se pudo guardar la clave.',
      clearFailed: 'No se pudo borrar la clave.',
      getKey: 'Obtener clave',
      quotaFree: 'Sin clave',
      quotaKeyed: 'Con clave gratuita',
      pricing: 'Precios y límites',
      'free.naver': 'No disponible',
      'keyed.naver': '25.000 al día (total APIs Naver)',
      'free.exa': 'No disponible',
      'keyed.exa': '$10 en créditos/mes (~1.400 búsquedas)',
      'free.brave': 'No disponible',
      'keyed.brave': '$5 en créditos/mes (~1.000 búsquedas)',
      'free.kakao': 'No disponible',
      'keyed.kakao': '30.000 búsquedas web al día',
      'free.you': '100 al día',
      'keyed.you': '$10 al registro + $90 tras verificar por 60 días (~20.000)',
      'free.parallel': 'Uso personal ligero',
      'keyed.parallel': '$5/mes con tarjeta (~5.000)',
      'free.keenable': '1.000/hora por IP',
      'keyed.keenable': '100.000 al mes',
      'free.tavily': 'Uso limitado',
      'keyed.tavily': '1.000 créditos/mes (1.000 básicas)',
      'free.tinyfish': 'No disponible',
      'keyed.tinyfish': '12.000 al día (30/minuto)',
      'free.jina': 'No disponible',
      'keyed.jina': '10M tokens iniciales (~1.000)',
      'free.firecrawl': 'Uso limitado por IP',
      'keyed.firecrawl': '1.000 créditos/mes (hasta 500)',
      'free.bing': 'Sin límite fijo; uso intenso puede bloquearse',
      'brief.optional': '{free} sin clave · clave: {keyed}',
      'brief.required': 'Requiere clave · {keyed}',
      'brief.keyed': 'Con clave · {keyed}',
      'brief.none': 'Sin clave · sin límite fijo',
      'briefFree.you': '100/día',
      'briefFree.parallel': 'uso ligero',
      'briefFree.keenable': '1.000/h',
      'briefFree.tavily': 'limitado',
      'briefFree.firecrawl': 'limitado',
      'briefKeyed.naver': '25.000/día',
      'briefKeyed.exa': '~1.400/mes',
      'briefKeyed.brave': '~1.000/mes',
      'briefKeyed.kakao': '30.000/día',
      'briefKeyed.you': '~20.000 en 60 días',
      'briefKeyed.parallel': '~5.000/mes',
      'briefKeyed.keenable': '100.000/mes',
      'briefKeyed.tavily': '1.000/mes',
      'briefKeyed.tinyfish': '12.000/día',
      'briefKeyed.jina': '~1.000 al alta',
      'briefKeyed.firecrawl': '500/mes',
      'note.naver': 'Desde 2026-07-31 las claves nuevas se emiten en NAVER API HUB (NAVER Cloud).',
      'note.exa': 'También funciona una clave guardada en `~/.dsh/exa-api-key`.',
      'note.brave': 'También funciona una clave guardada en `~/.dsh/brave-api-key`.',
      'note.firecrawl': 'Sin clave puede rechazarse bajo VPN o proxy.',
      'note.kakao': 'En Kakao Developers, abre tu app → Platform keys y copia "REST API key".',
      'country.KR': 'Corea',
      'country.US': 'EE. UU.',
      'country.IL': 'Israel',
      'country.DE': 'Alemania',
      'owner.tavily': 'adquirida por Nebius (Países Bajos)',
      'owner.jina': 'adquirida por Elastic',
      'signup.optional': 'Registrarse amplía el límite',
      'signup.required': 'Requiere registro y clave',
      'signup.none': 'Sin registro',
      'pick.auto': 'Auto',
      'pick.autoDetail': 'Prueba los motores en el orden configurado en la página del complemento',
      'pick.korea': 'Corea (Naver + Kakao)',
      'pick.koreaDetail': 'Busca en Naver y Kakao a la vez',
      'pick.koreaReady': 'Naver y Kakao juntos · usa claves guardadas',
      'pick.koreaNeedsKey': 'Necesita clave de Naver o Kakao',
      'pick.koreaGroup': 'Corea por motor',
      'pick.koreaGroupDetail': 'Naver y Kakao listados por motor',
      'pick.koreaSeq': 'Corea por turnos',
      'pick.koreaSeqDetail': 'Naver primero y luego Kakao si falla',
      'pick.placeholder': 'Buscar motor',
      'pick.empty': 'Sin motores',
      'pick.noResults': 'Ningún motor coincide',
      'group.auto': 'Automático',
      'group.used': 'En modo auto, por orden',
      'group.unused': 'Fuera de modo auto',
      'group.engines': 'Motores',
      'menu.group': 'Búsqueda',
      'menu.search': 'Buscar',
      'menu.searchDetail': 'Solo esta petición, con auto o el motor elegido',
      'menu.searchHint': '[motor] [max|cantidad] <pregunta>',
      'menu.single': 'Solo esta petición, solo con {title}',
      'menu.singleHint': '[max|cantidad] <pregunta>',
      'menu.attachments': 'Una búsqueda no admite adjuntos. Quítalos o envía sin el comando.',
      'menu.failed': 'No se pudo preparar la búsqueda.',
      'menu.sendFailed': 'No se pudo enviar la búsqueda: {message}',
      'menu.turnOff': 'Desactivar búsqueda',
      'menu.turnOffDetail': 'Solo este chat · el modelo deja de ver las herramientas de búsqueda',
      'menu.turnOn': 'Activar búsqueda',
      'menu.turnOnDetail': 'Solo este chat · vuelve al motor que tenía',
      'menu.switchHint': 'Pulsa Enter para cambiar',
      'menu.switchNoQuestion': 'Activar o desactivar no lleva pregunta.',
      'notice.close': 'Cerrar aviso',
      'chip.label': 'Búsqueda · {title}',
      'chip.count': '{n} resultados',
      'chip.max': 'máx',
      'toggle.on': 'Buscar',
      'toggle.off': 'Buscar',
      'toggle.label': 'Buscar · {engine}',
      'toggle.title': 'Motor de búsqueda web para este chat',
      'toggle.menu': 'Búsqueda web en este chat',
      'toggle.offItem': 'Búsqueda desactivada',
      'toggle.turnOff': 'Desactivar búsqueda en este chat',
      'toggle.turnOn': 'Reactivar búsqueda en este chat',
      'toggle.offDetail': 'Solo este chat · leer páginas con URL sigue activo',
      'toggle.loading': 'Leyendo motores',
      'toggle.notPinnable': 'DSH usa el motor de otro complemento. Configura el motor en esta página.',
      'toggle.failed': 'No se pudo cambiar la búsqueda',
      orderTitle: 'Orden automático de motores',
      orderHint: 'El motor automático (`/search auto`) prueba los motores marcados de arriba abajo. Los desmarcados siguen disponibles por nombre.',
      orderReset: 'Orden predeterminado',
      orderSaved: 'Guardado. Aplica en la próxima búsqueda.',
      orderFailed: 'No se pudo guardar el orden.',
      orderLoading: 'Leyendo el orden…',
      orderUnavailable: 'El orden aún no está disponible. Reinicia DSH si acabas de actualizar.',
      orderReadOnly: 'Los ajustes son de solo lectura aquí.',
      orderEmpty: 'Ningún motor marcado; el modo automático no buscará.',
      moveUp: 'Subir {name}',
      moveDown: 'Bajar {name}',
      moved: '{name} ahora es el número {n}.',
      keysTitle: 'Claves y límites',
      countLabel: 'Resultados por búsqueda',
      countRangeHint: '1 a {max} · predeterminado {def}',
      countCutHint: '1 a {max} · predeterminado {def} (la API no acepta límite; se recorta luego)',
      countKeyless: 'hasta {n} sin clave',
      countKeylessFixed: 'fijo en {n} sin clave',
      'countCost.parallel': 'Con clave, más de 10 resultados añaden $1 por cada 1.000 búsquedas.',
      'countCost.exa': 'Hasta 10 en el precio base; cada resultado extra cuesta $1 por cada 1.000.',
      'countCost.jina': 'Cada búsqueda consume tokens (desde 10.000).',
      'countCost.firecrawl': 'Cada 10 resultados consumen 2 créditos.',
      countRange: 'Introduce un entero entre 1 y {max}.',
      countSaved: 'Guardado: {n} resultados desde la próxima búsqueda.',
      countFailed: 'No se pudo guardar el número.'
    }

    const fr = {
      title: 'Recherche',
      summary: 'Ordre des moteurs et clés. Une clé augmente le quota et certains moteurs en exigent une.',
      engineKeyless: 'Sans clé : You.com, Parallel, Keenable, Tavily, Firecrawl, Bing',
      engineKeyed: 'Clé requise : Exa, Brave, Naver, Kakao (Daum), TinyFish, Jina',
      engineCombined: 'Combinés : Corée (Naver + Kakao), trois modes ci-dessous',
      commandsTitle: 'Moteur et nombre pour une recherche',
      commandsHint: 'Tapez dans la discussion. Nombre entre 1 et 100 (plafonné au maximum du moteur).',
      'example.ko': 'Naver et Kakao ensemble, résultats communs en premier',
      'example.koGroup': 'Naver et Kakao ensemble, groupés par moteur',
      'example.koSeq': 'Naver d’abord, puis Kakao en cas d’échec',
      'example.count': '30 résultats, cette recherche uniquement',
      'example.max': 'le maximum du moteur, cette recherche uniquement',
      webTitle: 'Moteur de recherche web',
      webHint: 'Moteur utilisé par `web_search`. Identique au paramètre dans les réglages DSH.',
      webLabel: 'Moteur web',
      webDefault: 'DSH par défaut',
      webMissing: '{id} (non enregistré)',
      webSaving: 'Enregistrement.',
      webSaved: 'Enregistré. Moteur : {name}',
      webFailed: 'Échec de l’enregistrement.',
      webReadOnly: 'Le profil verrouille ce paramètre.',
      webLoading: 'Lecture du paramètre.',
      webUnavailable: 'Modifiez ce réglage dans les paramètres DSH.',
      description: 'Choisissez l’ordre des moteurs du mode automatique et saisissez vos clés API (stockées de manière sécurisée dans DSH).',
      checking: 'Vérification des clés…',
      stillChecking: 'État des clés indisponible pour l’instant. L’enregistrement fonctionne.',
      stateKeyed: 'Clé définie',
      statePartial: 'Partielle',
      stateKeyless: 'Sans clé, quota réduit',
      stateNeeded: 'Clé requise',
      stateNone: 'Aucune clé',
      apiKey: 'Clé API',
      apiKeyOptional: 'Clé API (optionnelle)',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'Clé REST API',
      storedKey: 'Clé enregistrée :',
      storedLabel: 'commence par {head} et finit par {tail}',
      storedHidden: 'masquée car courte',
      storedElsewhere: 'définie hors page (env ou .env)',
      placeholder: 'Coller la clé',
      placeholderOptional: 'Vide : sans clé',
      save: 'Enregistrer',
      saving: 'Enregistrement…',
      clear: 'Effacer',
      clearing: 'Effacement…',
      saved: 'Enregistré pour la prochaine recherche.',
      cleared: 'Effacé.',
      required: 'Saisissez une clé d’abord.',
      invalid: 'Caractères non valides dans la clé.',
      readOnly: 'Coffre d’identifiants en lecture seule.',
      failed: 'Échec de l’enregistrement.',
      clearFailed: 'Échec de l’effacement.',
      getKey: 'Obtenir une clé',
      quotaFree: 'Sans clé',
      quotaKeyed: 'Clé gratuite',
      pricing: 'Tarifs et limites',
      'free.naver': 'Indisponible',
      'keyed.naver': '25 000/jour (total APIs Naver)',
      'free.exa': 'Indisponible',
      'keyed.exa': '10 $/mois de crédits (~1 400 recherches)',
      'free.brave': 'Indisponible',
      'keyed.brave': '5 $/mois de crédits (~1 000 recherches)',
      'free.kakao': 'Indisponible',
      'keyed.kakao': '30 000/jour',
      'free.you': '100/jour',
      'keyed.you': '10 $ + 90 $ après vérif., 60 j (~20 000)',
      'free.parallel': 'Usage personnel léger',
      'keyed.parallel': '5 $/mois avec carte (~5 000)',
      'free.keenable': '1 000/h par IP',
      'keyed.keenable': '100 000/mois',
      'free.tavily': 'Limité',
      'keyed.tavily': '1 000 crédits/mois (1 000 basiques)',
      'free.tinyfish': 'Indisponible',
      'keyed.tinyfish': '12 000/jour (30/min)',
      'free.jina': 'Indisponible',
      'keyed.jina': '10 M jetons offerts (~1 000)',
      'free.firecrawl': 'Limité par IP',
      'keyed.firecrawl': '1 000 crédits/mois (jusqu’à 500)',
      'free.bing': 'Sans limite fixe (blocage possible si intensif)',
      'brief.optional': '{free} sans clé · clé : {keyed}',
      'brief.required': 'Clé requise · {keyed}',
      'brief.keyed': 'Clé définie · {keyed}',
      'brief.none': 'Sans clé · illimité',
      'briefFree.you': '100/j',
      'briefFree.parallel': 'léger',
      'briefFree.keenable': '1 000/h',
      'briefFree.tavily': 'limité',
      'briefFree.firecrawl': 'limité',
      'briefKeyed.naver': '25 000/j',
      'briefKeyed.exa': '~1 400/mois',
      'briefKeyed.brave': '~1 000/mois',
      'briefKeyed.kakao': '30 000/j',
      'briefKeyed.you': '~20 000 / 60 j',
      'briefKeyed.parallel': '~5 000/mois',
      'briefKeyed.keenable': '100 000/mois',
      'briefKeyed.tavily': '1 000/mois',
      'briefKeyed.tinyfish': '12 000/j',
      'briefKeyed.jina': '~1 000 à l’inscription',
      'briefKeyed.firecrawl': '500/mois',
      'note.naver': 'Nouvelles clés via NAVER API HUB depuis le 2026-07-31.',
      'note.exa': 'Une clé dans `~/.dsh/exa-api-key` fonctionne aussi.',
      'note.brave': 'Une clé dans `~/.dsh/brave-api-key` fonctionne aussi.',
      'note.firecrawl': 'Sans clé, peut être refusé derrière un VPN/proxy.',
      'note.kakao': 'Dans Kakao Developers, ouvrez Platform keys et copiez "REST API key".',
      'country.KR': 'Corée',
      'country.US': 'États-Unis',
      'country.IL': 'Israël',
      'country.DE': 'Allemagne',
      'owner.tavily': 'acquis par Nebius (Pays-Bas)',
      'owner.jina': 'acquis par Elastic',
      'signup.optional': 'Un compte augmente le quota',
      'signup.required': 'Compte et clé requis',
      'signup.none': 'Sans inscription',
      'pick.auto': 'Auto',
      'pick.autoDetail': 'Essaie les moteurs dans l’ordre de la page',
      'pick.korea': 'Corée (Naver + Kakao)',
      'pick.koreaDetail': 'Cherche sur Naver et Kakao ensemble',
      'pick.koreaReady': 'Naver + Kakao · clés enregistrées',
      'pick.koreaNeedsKey': 'Clé Naver ou Kakao requise',
      'pick.koreaGroup': 'Corée par moteur',
      'pick.koreaGroupDetail': 'Naver et Kakao listés par moteur',
      'pick.koreaSeq': 'Corée séquentiel',
      'pick.koreaSeqDetail': 'Naver d’abord, puis Kakao si vide',
      'pick.placeholder': 'Chercher un moteur',
      'pick.empty': 'Aucun moteur',
      'pick.noResults': 'Aucun résultat',
      'group.auto': 'Automatique',
      'group.used': 'Utilisés en auto, dans l’ordre',
      'group.unused': 'Hors mode auto',
      'group.engines': 'Moteurs',
      'menu.group': 'Recherche',
      'menu.search': 'Recherche',
      'menu.searchDetail': 'Pour cette requête, en auto ou moteur choisi',
      'menu.searchHint': '[moteur] [max|nombre] <question>',
      'menu.single': 'Pour cette requête, avec {title} seul',
      'menu.singleHint': '[max|nombre] <question>',
      'menu.attachments': 'Pas de pièces jointes avec une commande de recherche.',
      'menu.failed': 'Impossible de préparer la recherche.',
      'menu.sendFailed': 'Échec d’envoi : {message}',
      'menu.turnOff': 'Couper la recherche',
      'menu.turnOffDetail': 'Cette discussion seulement · le modèle ne voit plus les outils de recherche',
      'menu.turnOn': 'Activer la recherche',
      'menu.turnOnDetail': 'Cette discussion seulement · retour au moteur d’avant',
      'menu.switchHint': 'Entrée pour basculer',
      'menu.switchNoQuestion': 'Activer ou couper ne prend pas de question.',
      'notice.close': 'Fermer l’avis',
      'chip.label': 'Recherche · {title}',
      'chip.count': '{n} résultats',
      'chip.max': 'max',
      'toggle.on': 'Recherche',
      'toggle.off': 'Recherche',
      'toggle.label': 'Recherche · {engine}',
      'toggle.title': 'Moteur web de cette discussion',
      'toggle.menu': 'Recherche web pour cette discussion',
      'toggle.offItem': 'Recherche coupée',
      'toggle.turnOff': 'Couper la recherche ici',
      'toggle.turnOn': 'Réactiver la recherche ici',
      'toggle.offDetail': 'Cette discussion seule · la lecture d’URL reste active',
      'toggle.loading': 'Lecture des moteurs',
      'toggle.notPinnable': 'DSH utilise le moteur d’un autre plug-in.',
      'toggle.failed': 'Échec du changement',
      orderTitle: 'Ordre du moteur automatique',
      orderHint: '`/search auto` essaie les moteurs cochés de haut en bas.',
      orderReset: 'Ordre par défaut',
      orderSaved: 'Enregistré.',
      orderFailed: 'Échec de l’enregistrement.',
      orderLoading: 'Lecture de l’ordre…',
      orderUnavailable: 'Ordre indisponible. Redémarrez DSH si besoin.',
      orderReadOnly: 'Paramètres en lecture seule.',
      orderEmpty: 'Aucun moteur coché.',
      moveUp: 'Monter {name}',
      moveDown: 'Descendre {name}',
      moved: '{name} est maintenant #{n}.',
      keysTitle: 'Clés et limites',
      countLabel: 'Résultats par recherche',
      countRangeHint: '1 à {max} · défaut {def}',
      countCutHint: '1 à {max} · défaut {def} (coupé après réception)',
      countKeyless: 'jusqu’à {n} sans clé',
      countKeylessFixed: 'fixé à {n} sans clé',
      'countCost.parallel': 'Avec clé, >10 résultats : +1 $ / 1 000 recherches.',
      'countCost.exa': '10 inclus ; +1 $ / 1 000 résultats supplémentaires.',
      'countCost.jina': 'Consomme des jetons (dès 10 000).',
      'countCost.firecrawl': '2 crédits par tranche de 10 résultats.',
      countRange: 'Entrez un entier de 1 à {max}.',
      countSaved: 'Enregistré : {n} résultats dès la prochaine recherche.',
      countFailed: 'Échec de l’enregistrement.'
    }

    const de = {
      title: 'Suche',
      summary: 'Engine-Reihenfolge und Schlüssel. Ein Schlüssel erhöht das Limit.',
      engineKeyless: 'Ohne Schlüssel: You.com, Parallel, Keenable, Tavily, Firecrawl, Bing',
      engineKeyed: 'Mit Schlüssel: Exa, Brave, Naver, Kakao (Daum), TinyFish, Jina',
      engineCombined: 'Kombiniert: Korea (Naver + Kakao), drei Varianten unten',
      commandsTitle: 'Engine und Trefferzahl für eine Suche',
      commandsHint: 'Im Chat eingeben. Anzahl 1–100 (wird auf das Engine-Maximum begrenzt).',
      'example.ko': 'Naver & Kakao gemeinsam, beidseitige Treffer zuerst',
      'example.koGroup': 'Naver & Kakao gemeinsam, nach Engine gruppiert',
      'example.koSeq': 'Zuerst Naver, Kakao nur bei Fehlschlag oder Leere',
      'example.count': '30 Treffer, nur diese Suche',
      'example.max': 'Maximum der Engine, nur diese Suche',
      webTitle: 'Engine für Websuche',
      webHint: 'Von `web_search` genutzte Engine. Synchron mit den DSH-Einstellungen.',
      webLabel: 'Websuchmaschine',
      webDefault: 'DSH-Standard',
      webMissing: '{id} (nicht registriert)',
      webSaving: 'Speichern.',
      webSaved: 'Gespeichert. Websuche: {name}',
      webFailed: 'Speichern fehlgeschlagen.',
      webReadOnly: 'Vom Profil gesperrt.',
      webLoading: 'Lese Websuche-Einstellung.',
      webUnavailable: 'Bitte in den DSH-Einstellungen ändern.',
      description: 'Lege Reihenfolge und API-Schlüssel der Suchmaschinen fest. Ohne Schlüssel gelten kleinere Kontingente; Schlüssel landen im DSH-Tresor.',
      checking: 'Prüfe gespeicherte Schlüssel…',
      stillChecking: 'Schlüsselstatus lädt noch. Speichern geht bereits.',
      stateKeyed: 'Schlüssel gesetzt',
      statePartial: 'Teilweise',
      stateKeyless: 'Ohne Schlüssel (klein)',
      stateNeeded: 'Schlüssel nötig',
      stateNone: 'Kein Schlüssel',
      apiKey: 'API-Schlüssel',
      apiKeyOptional: 'API-Schlüssel (optional)',
      clientId: 'Client-ID',
      clientSecret: 'Client Secret',
      restApiKey: 'REST-API-Schlüssel',
      storedKey: 'Gespeichert:',
      storedLabel: 'beginnt mit {head}, endet auf {tail}',
      storedHidden: 'kurz (verborgen)',
      storedElsewhere: 'extern gesetzt (Umgebung/.env)',
      placeholder: 'Schlüssel einfügen',
      placeholderOptional: 'Leer: ohne Schlüssel',
      save: 'Speichern',
      saving: 'Speichern…',
      clear: 'Löschen',
      clearing: 'Löschen…',
      saved: 'Gespeichert.',
      cleared: 'Gelöscht.',
      required: 'Bitte zuerst Schlüssel eingeben.',
      invalid: 'Ungültige Zeichen im Schlüssel.',
      readOnly: 'Tresor ist schreibgeschützt.',
      failed: 'Schlüssel konnte nicht gespeichert werden.',
      clearFailed: 'Löschen fehlgeschlagen.',
      getKey: 'Schlüssel holen',
      quotaFree: 'Ohne Schlüssel',
      quotaKeyed: 'Kostenloser Schlüssel',
      pricing: 'Preise & Limits',
      'free.naver': 'Nicht verfügbar',
      'keyed.naver': '25.000/Tag (alle Naver-APIs)',
      'free.exa': 'Nicht verfügbar',
      'keyed.exa': '$10 Guthaben/Monat (~1.400 Suchen)',
      'free.brave': 'Nicht verfügbar',
      'keyed.brave': '$5 Guthaben/Monat (~1.000 Suchen)',
      'free.kakao': 'Nicht verfügbar',
      'keyed.kakao': '30.000 Websuchen/Tag',
      'free.you': '100/Tag',
      'keyed.you': '$10 + $90 nach Verifizierung, 60 Tage (~20.000)',
      'free.parallel': 'Leichte Privatnutzung',
      'keyed.parallel': '$5/Monat mit Karte (~5.000)',
      'free.keenable': '1.000/Std. pro IP',
      'keyed.keenable': '100.000/Monat',
      'free.tavily': 'Gering',
      'keyed.tavily': '1.000 Credits/Monat (1.000 Basis)',
      'free.tinyfish': 'Nicht verfügbar',
      'keyed.tinyfish': '12.000/Tag (30/Min.)',
      'free.jina': 'Nicht verfügbar',
      'keyed.jina': '10 Mio. Token gratis (~1.000)',
      'free.firecrawl': 'Gering pro IP',
      'keyed.firecrawl': '1.000 Credits/Monat (bis 500)',
      'free.bing': 'Kein festes Limit',
      'brief.optional': '{free} ohne · mit: {keyed}',
      'brief.required': 'Schlüssel nötig · {keyed}',
      'brief.keyed': 'Schlüssel gesetzt · {keyed}',
      'brief.none': 'Kein Schlüssel · offen',
      'briefFree.you': '100/Tag',
      'briefFree.parallel': 'leicht',
      'briefFree.keenable': '1.000/Std.',
      'briefFree.tavily': 'wenig',
      'briefFree.firecrawl': 'wenig',
      'briefKeyed.naver': '25.000/Tag',
      'briefKeyed.exa': '~1.400/Monat',
      'briefKeyed.brave': '~1.000/Monat',
      'briefKeyed.kakao': '30.000/Tag',
      'briefKeyed.you': '~20.000 / 60 T.',
      'briefKeyed.parallel': '~5.000/Monat',
      'briefKeyed.keenable': '100.000/Monat',
      'briefKeyed.tavily': '1.000/Monat',
      'briefKeyed.tinyfish': '12.000/Tag',
      'briefKeyed.jina': '~1.000 Start',
      'briefKeyed.firecrawl': '500/Monat',
      'note.naver': 'Neue Schlüssel ab 2026-07-31 über NAVER API HUB.',
      'note.exa': 'Auch `~/.dsh/exa-api-key` wird gelesen.',
      'note.brave': 'Auch `~/.dsh/brave-api-key` wird gelesen.',
      'note.firecrawl': 'Ohne Schlüssel ggf. hinter VPN/Proxy blockiert.',
      'note.kakao': 'In Kakao Developers Platform keys → "REST API key" kopieren.',
      'country.KR': 'Korea',
      'country.US': 'USA',
      'country.IL': 'Israel',
      'country.DE': 'Deutschland',
      'owner.tavily': 'übernommen von Nebius (NL)',
      'owner.jina': 'übernommen von Elastic',
      'signup.optional': 'Konto erhöht Limit',
      'signup.required': 'Konto & Schlüssel nötig',
      'signup.none': 'Keine Anmeldung',
      'pick.auto': 'Auto',
      'pick.autoDetail': 'Reihenfolge der Plug-in-Seite',
      'pick.korea': 'Korea (Naver + Kakao)',
      'pick.koreaDetail': 'Naver und Kakao zusammen',
      'pick.koreaReady': 'Naver + Kakao · Schlüssel aktiv',
      'pick.koreaNeedsKey': 'Naver- oder Kakao-Schlüssel nötig',
      'pick.koreaGroup': 'Korea nach Engine',
      'pick.koreaGroupDetail': 'Naver und Kakao getrennt gelistet',
      'pick.koreaSeq': 'Korea nacheinander',
      'pick.koreaSeqDetail': 'Erst Naver, bei Bedarf Kakao',
      'pick.placeholder': 'Engine suchen',
      'pick.empty': 'Keine Engines',
      'pick.noResults': 'Keine Treffer',
      'group.auto': 'Automatisch',
      'group.used': 'In Auto aktiv, in Reihenfolge',
      'group.unused': 'Nicht in Auto',
      'group.engines': 'Engines',
      'menu.group': 'Suche',
      'menu.search': 'Suche',
      'menu.searchDetail': 'Nur diese Anfrage, Auto oder gewählte Engine',
      'menu.searchHint': '[Engine] [max|Anzahl] <Frage>',
      'menu.single': 'Nur diese Anfrage, nur mit {title}',
      'menu.singleHint': '[max|Anzahl] <Frage>',
      'menu.attachments': 'Suche unterstützt keine Anhänge.',
      'menu.failed': 'Suche konnte nicht vorbereitet werden.',
      'menu.sendFailed': 'Senden fehlgeschlagen: {message}',
      'menu.turnOff': 'Suche aus',
      'menu.turnOffDetail': 'Nur dieser Chat · das Modell sieht die Suchwerkzeuge nicht mehr',
      'menu.turnOn': 'Suche an',
      'menu.turnOnDetail': 'Nur dieser Chat · zurück zur vorherigen Engine',
      'menu.switchHint': 'Enter zum Umschalten',
      'menu.switchNoQuestion': 'Ein- und Ausschalten nimmt keine Frage.',
      'notice.close': 'Hinweis schließen',
      'chip.label': 'Suche · {title}',
      'chip.count': '{n} Treffer',
      'chip.max': 'Max',
      'toggle.on': 'Suche',
      'toggle.off': 'Suche',
      'toggle.label': 'Suche · {engine}',
      'toggle.title': 'Websuchmaschine für diesen Chat',
      'toggle.menu': 'Websuche für diesen Chat',
      'toggle.offItem': 'Suche aus',
      'toggle.turnOff': 'Suche hier ausschalten',
      'toggle.turnOn': 'Suche hier wieder einschalten',
      'toggle.offDetail': 'Nur dieser Chat · URLs lesen bleibt aktiv',
      'toggle.loading': 'Lade Engines',
      'toggle.notPinnable': 'DSH nutzt ein anderes Such-Plug-in.',
      'toggle.failed': 'Änderung fehlgeschlagen',
      orderTitle: 'Automatische Reihenfolge',
      orderHint: '`/search auto` probiert markierte Engines von oben nach unten.',
      orderReset: 'Standardreihenfolge',
      orderSaved: 'Gespeichert.',
      orderFailed: 'Speichern fehlgeschlagen.',
      orderLoading: 'Lade Reihenfolge…',
      orderUnavailable: 'Reihenfolge noch nicht verfügbar.',
      orderReadOnly: 'Schreibgeschützt.',
      orderEmpty: 'Keine Engine markiert.',
      moveUp: '{name} nach oben',
      moveDown: '{name} nach unten',
      moved: '{name} ist jetzt auf Platz {n}.',
      keysTitle: 'Schlüssel & Limits',
      countLabel: 'Treffer pro Suche',
      countRangeHint: '1 bis {max} · Standard {def}',
      countCutHint: '1 bis {max} · Standard {def} (nach Abruf gekürzt)',
      countKeyless: 'bis {n} ohne Schlüssel',
      countKeylessFixed: 'fest {n} ohne Schlüssel',
      'countCost.parallel': 'Mit Schlüssel ab >10 Treffern: +$1 / 1.000 Suchen.',
      'countCost.exa': 'Bis 10 im Grundpreis; je weitere 1.000 Treffer $1.',
      'countCost.jina': 'Verbraucht Token (ab 10.000).',
      'countCost.firecrawl': '2 Credits je 10 Treffer.',
      countRange: 'Ganze Zahl von 1 bis {max} eingeben.',
      countSaved: 'Gespeichert: {n} Treffer ab der nächsten Suche.',
      countFailed: 'Speichern fehlgeschlagen.'
    }

    const ru = {
      title: 'Поиск',
      summary: 'Порядок движков и ключи. Ключ повышает лимит; некоторым движкам он обязателен.',
      engineKeyless: 'Без ключа: You.com, Parallel, Keenable, Tavily, Firecrawl, Bing',
      engineKeyed: 'Нужен ключ: Exa, Brave, Naver, Kakao (Daum), TinyFish, Jina',
      engineCombined: 'Сводные: Корея (Naver + Kakao), три режима ниже',
      commandsTitle: 'Движок и количество на один поиск',
      commandsHint: 'Вводите в чате. Количество 1–100 (не выше максимума движка).',
      'example.ko': 'Naver и Kakao вместе, общие страницы первыми',
      'example.koGroup': 'Naver и Kakao вместе, с разбивкой по движкам',
      'example.koSeq': 'Сначала Naver, затем Kakao при неудаче',
      'example.count': '30 результатов, только этот поиск',
      'example.max': 'максимум движка, только этот поиск',
      webTitle: 'Движок веб-поиска',
      webHint: 'Движок для `web_search`. Синхронизировано с настройками DSH.',
      webLabel: 'Поисковый движок',
      webDefault: 'По умолчанию DSH',
      webMissing: '{id} (не зарегистрирован)',
      webSaving: 'Сохранение.',
      webSaved: 'Сохранено. Движок: {name}',
      webFailed: 'Не удалось сохранить.',
      webReadOnly: 'Настройка зафиксирована профилем.',
      webLoading: 'Чтение настройки.',
      webUnavailable: 'Измените это в настройках DSH.',
      description: 'Задайте порядок движков для автопоиска и API-ключи (хранятся безопасно в хранилище DSH).',
      checking: 'Проверка ключей…',
      stillChecking: 'Статус ключей загружается; сохранение работает.',
      stateKeyed: 'Ключ задан',
      statePartial: 'Частично',
      stateKeyless: 'Без ключа (мал. лимит)',
      stateNeeded: 'Нужен ключ',
      stateNone: 'Без ключа',
      apiKey: 'API-ключ',
      apiKeyOptional: 'API-ключ (необяз.)',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'REST API ключ',
      storedKey: 'Сохранён:',
      storedLabel: 'начинается с {head}, заканчивается на {tail}',
      storedHidden: 'скрыт (короткий)',
      storedElsewhere: 'задан извне (env/.env)',
      placeholder: 'Вставьте ключ',
      placeholderOptional: 'Пусто: без ключа',
      save: 'Сохранить',
      saving: 'Сохранение…',
      clear: 'Очистить',
      clearing: 'Очистка…',
      saved: 'Сохранено для следующего поиска.',
      cleared: 'Очищено.',
      required: 'Сначала введите ключ.',
      invalid: 'Недопустимые символы в ключе.',
      readOnly: 'Хранилище только для чтения.',
      failed: 'Не удалось сохранить.',
      clearFailed: 'Не удалось очистить.',
      getKey: 'Получить ключ',
      quotaFree: 'Без ключа',
      quotaKeyed: 'Бесплатный ключ',
      pricing: 'Тарифы и лимиты',
      'free.naver': 'Недоступно',
      'keyed.naver': '25 000/день (все API Naver)',
      'free.exa': 'Недоступно',
      'keyed.exa': '$10/мес (~1 400 поисков)',
      'free.brave': 'Недоступно',
      'keyed.brave': '$5/мес (~1 000 поисков)',
      'free.kakao': 'Недоступно',
      'keyed.kakao': '30 000/день',
      'free.you': '100/день',
      'keyed.you': '$10 + $90 на 60 дн. (~20 000)',
      'free.parallel': 'Лёгкое личное исп.',
      'keyed.parallel': '$5/мес с картой (~5 000)',
      'free.keenable': '1 000/ч с IP',
      'keyed.keenable': '100 000/мес',
      'free.tavily': 'Мало',
      'keyed.tavily': '1 000 кредитов/мес',
      'free.tinyfish': 'Недоступно',
      'keyed.tinyfish': '12 000/день (30/мин)',
      'free.jina': 'Недоступно',
      'keyed.jina': '10M токенов (~1 000)',
      'free.firecrawl': 'Мало с IP',
      'keyed.firecrawl': '1 000 кредитов/мес (до 500)',
      'free.bing': 'Без жёсткого лимита',
      'brief.optional': '{free} без ключа · ключ: {keyed}',
      'brief.required': 'Нужен ключ · {keyed}',
      'brief.keyed': 'Ключ задан · {keyed}',
      'brief.none': 'Без ключа · без лимита',
      'briefFree.you': '100/день',
      'briefFree.parallel': 'лёгкий',
      'briefFree.keenable': '1 000/ч',
      'briefFree.tavily': 'мало',
      'briefFree.firecrawl': 'мало',
      'briefKeyed.naver': '25 000/день',
      'briefKeyed.exa': '~1 400/мес',
      'briefKeyed.brave': '~1 000/мес',
      'briefKeyed.kakao': '30 000/день',
      'briefKeyed.you': '~20 000 за 60 дн.',
      'briefKeyed.parallel': '~5 000/мес',
      'briefKeyed.keenable': '100 000/мес',
      'briefKeyed.tavily': '1 000/мес',
      'briefKeyed.tinyfish': '12 000/день',
      'briefKeyed.jina': '~1 000 старт',
      'briefKeyed.firecrawl': '500/мес',
      'note.naver': 'Новые ключи с 2026-07-31 — через NAVER API HUB.',
      'note.exa': 'Ключ из `~/.dsh/exa-api-key` тоже работает.',
      'note.brave': 'Ключ из `~/.dsh/brave-api-key` тоже работает.',
      'note.firecrawl': 'Без ключа может отклоняться под VPN/прокси.',
      'note.kakao': 'В Kakao Developers скопируйте "REST API key" в Platform keys.',
      'country.KR': 'Корея',
      'country.US': 'США',
      'country.IL': 'Израиль',
      'country.DE': 'Германия',
      'owner.tavily': 'приобретён Nebius (Нидерланды)',
      'owner.jina': 'приобретён Elastic',
      'signup.optional': 'Регистрация повышает лимит',
      'signup.required': 'Нужны регистрация и ключ',
      'signup.none': 'Без регистрации',
      'pick.auto': 'Авто',
      'pick.autoDetail': 'Перебирает движки в заданном порядке',
      'pick.korea': 'Корея (Naver + Kakao)',
      'pick.koreaDetail': 'Поиск в Naver и Kakao вместе',
      'pick.koreaReady': 'Naver + Kakao · заданные ключи',
      'pick.koreaNeedsKey': 'Нужен ключ Naver или Kakao',
      'pick.koreaGroup': 'Корея по движкам',
      'pick.koreaGroupDetail': 'Naver и Kakao по отдельности',
      'pick.koreaSeq': 'Корея по очереди',
      'pick.koreaSeqDetail': 'Сначала Naver, затем Kakao',
      'pick.placeholder': 'Найти движок',
      'pick.empty': 'Нет движков',
      'pick.noResults': 'Нет совпадений',
      'group.auto': 'Авто',
      'group.used': 'В автопоиске, по порядку',
      'group.unused': 'Не в автопоиске',
      'group.engines': 'Движки',
      'menu.group': 'Поиск',
      'menu.search': 'Поиск',
      'menu.searchDetail': 'Только этот запрос, авто или выбранный движок',
      'menu.searchHint': '[движок] [max|число] <вопрос>',
      'menu.single': 'Только этот запрос, только {title}',
      'menu.singleHint': '[max|число] <вопрос>',
      'menu.attachments': 'Поиск не принимает вложения.',
      'menu.failed': 'Не удалось подготовить поиск.',
      'menu.sendFailed': 'Не удалось отправить: {message}',
      'menu.turnOff': 'Выключить поиск',
      'menu.turnOffDetail': 'Только этот чат · модель перестаёт видеть инструменты поиска',
      'menu.turnOn': 'Включить поиск',
      'menu.turnOnDetail': 'Только этот чат · вернётся прежний движок',
      'menu.switchHint': 'Enter — переключить',
      'menu.switchNoQuestion': 'Включение и выключение не принимает вопрос.',
      'notice.close': 'Закрыть уведомление',
      'chip.label': 'Поиск · {title}',
      'chip.count': '{n} рез.',
      'chip.max': 'макс',
      'toggle.on': 'Поиск',
      'toggle.off': 'Поиск',
      'toggle.label': 'Поиск · {engine}',
      'toggle.title': 'Движок веб-поиска для этого чата',
      'toggle.menu': 'Веб-поиск для чата',
      'toggle.offItem': 'Поиск выкл.',
      'toggle.turnOff': 'Выключить поиск в чате',
      'toggle.turnOn': 'Включить поиск в чате',
      'toggle.offDetail': 'Только этот чат · чтение URL работает',
      'toggle.loading': 'Чтение движков',
      'toggle.notPinnable': 'DSH использует движок другого плагина.',
      'toggle.failed': 'Не удалось переключить',
      orderTitle: 'Порядок автопоиска',
      orderHint: '`/search auto` пробует отмеченные движки сверху вниз.',
      orderReset: 'По умолчанию',
      orderSaved: 'Сохранено.',
      orderFailed: 'Не удалось сохранить.',
      orderLoading: 'Чтение порядка…',
      orderUnavailable: 'Порядок недоступен. Перезапустите DSH.',
      orderReadOnly: 'Настройки только для чтения.',
      orderEmpty: 'Ни один движок не выбран.',
      moveUp: 'Выше {name}',
      moveDown: 'Ниже {name}',
      moved: '{name} теперь на позиции {n}.',
      keysTitle: 'Ключи и лимиты',
      countLabel: 'Результатов за поиск',
      countRangeHint: 'от 1 до {max} · по умолч. {def}',
      countCutHint: 'от 1 до {max} · по умолч. {def} (обрезается после ответа)',
      countKeyless: 'до {n} без ключа',
      countKeylessFixed: 'ровно {n} без ключа',
      'countCost.parallel': 'С ключом свыше 10 рез.: +$1 за 1 000 поисков.',
      'countCost.exa': 'До 10 в базе; далее $1 за 1 000.',
      'countCost.jina': 'Расходует токены (от 10 000).',
      'countCost.firecrawl': '2 кредита за каждые 10 результатов.',
      countRange: 'Введите целое число от 1 до {max}.',
      countSaved: 'Сохранено: {n} результатов.',
      countFailed: 'Не удалось сохранить число.'
    }

    const pt = {
      title: 'Busca',
      summary: 'Ordem dos motores e chaves. Uma chave aumenta o limite e alguns motores exigem uma.',
      engineKeyless: 'Sem chave: You.com, Parallel, Keenable, Tavily, Firecrawl, Bing',
      engineKeyed: 'Exigem chave: Exa, Brave, Naver, Kakao (Daum), TinyFish, Jina',
      engineCombined: 'Combinados: Coreia (Naver + Kakao), de três formas abaixo',
      commandsTitle: 'Motor e quantidade para uma busca',
      commandsHint: 'Digite no chat. Quantidade de 1 a 100 (limitada ao máximo do motor).',
      'example.ko': 'Naver e Kakao juntos; resultados em comum primeiro',
      'example.koGroup': 'Naver e Kakao juntos, listados por motor',
      'example.koSeq': 'Naver primeiro; Kakao só se Naver falhar',
      'example.count': '30 resultados, apenas esta busca',
      'example.max': 'máximo do motor, apenas esta busca',
      webTitle: 'Motor para busca na web',
      webHint: 'Motor usado por `web_search`. Sincronizado com as configurações do DSH.',
      webLabel: 'Motor de busca web',
      webDefault: 'Padrão do DSH',
      webMissing: '{id} (não registrado)',
      webSaving: 'Salvando.',
      webSaved: 'Salvo. Motor web: {name}',
      webFailed: 'Não foi possível salvar.',
      webReadOnly: 'Perfil bloqueou esta configuração.',
      webLoading: 'Lendo configuração.',
      webUnavailable: 'Altere nas configurações do DSH.',
      description: 'Escolha os motores e a ordem do modo automático e adicione suas chaves de API (guardadas no cofre do DSH).',
      checking: 'Verificando chaves…',
      stillChecking: 'Estado das chaves carregando; salvar continua funcionando.',
      stateKeyed: 'Chave salva',
      statePartial: 'Parcial',
      stateKeyless: 'Sem chave, cota baixa',
      stateNeeded: 'Chave necessária',
      stateNone: 'Sem chave',
      apiKey: 'Chave API',
      apiKeyOptional: 'Chave API (opcional)',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'Chave REST API',
      storedKey: 'Chave salva:',
      storedLabel: 'começa com {head} e termina com {tail}',
      storedHidden: 'oculta por ser curta',
      storedElsewhere: 'definida fora (env ou .env)',
      placeholder: 'Cole a chave',
      placeholderOptional: 'Vazio: sem chave',
      save: 'Salvar',
      saving: 'Salvando…',
      clear: 'Limpar',
      clearing: 'Limpando…',
      saved: 'Salvo para a próxima busca.',
      cleared: 'Limpo.',
      required: 'Digite uma chave primeiro.',
      invalid: 'Caracteres inválidos na chave.',
      readOnly: 'Cofre de credenciais somente leitura.',
      failed: 'Falha ao salvar a chave.',
      clearFailed: 'Falha ao limpar a chave.',
      getKey: 'Obter chave',
      quotaFree: 'Sem chave',
      quotaKeyed: 'Chave gratuita',
      pricing: 'Preços e limites',
      'free.naver': 'Indisponível',
      'keyed.naver': '25.000/dia (todas APIs Naver)',
      'free.exa': 'Indisponível',
      'keyed.exa': '$10/mês (~1.400 buscas)',
      'free.brave': 'Indisponível',
      'keyed.brave': '$5/mês (~1.000 buscas)',
      'free.kakao': 'Indisponível',
      'keyed.kakao': '30.000 buscas/dia',
      'free.you': '100/dia',
      'keyed.you': '$10 + $90 em 60 dias (~20.000)',
      'free.parallel': 'Uso pessoal leve',
      'keyed.parallel': '$5/mês com cartão (~5.000)',
      'free.keenable': '1.000/hora por IP',
      'keyed.keenable': '100.000/mês',
      'free.tavily': 'Pequeno',
      'keyed.tavily': '1.000 créditos/mês',
      'free.tinyfish': 'Indisponível',
      'keyed.tinyfish': '12.000/dia (30/min)',
      'free.jina': 'Indisponível',
      'keyed.jina': '10M tokens (~1.000)',
      'free.firecrawl': 'Pequeno por IP',
      'keyed.firecrawl': '1.000 créditos/mês (até 500)',
      'free.bing': 'Sem limite fixo',
      'brief.optional': '{free} sem chave · chave: {keyed}',
      'brief.required': 'Chave necessária · {keyed}',
      'brief.keyed': 'Chave salva · {keyed}',
      'brief.none': 'Sem chave · aberto',
      'briefFree.you': '100/dia',
      'briefFree.parallel': 'uso leve',
      'briefFree.keenable': '1.000/h',
      'briefFree.tavily': 'pouco',
      'briefFree.firecrawl': 'pouco',
      'briefKeyed.naver': '25.000/dia',
      'briefKeyed.exa': '~1.400/mês',
      'briefKeyed.brave': '~1.000/mês',
      'briefKeyed.kakao': '30.000/dia',
      'briefKeyed.you': '~20.000 em 60d',
      'briefKeyed.parallel': '~5.000/mês',
      'briefKeyed.keenable': '100.000/mês',
      'briefKeyed.tavily': '1.000/mês',
      'briefKeyed.tinyfish': '12.000/dia',
      'briefKeyed.jina': '~1.000 iniciais',
      'briefKeyed.firecrawl': '500/mês',
      'note.naver': 'Novas chaves desde 2026-07-31 vêm do NAVER API HUB.',
      'note.exa': 'Chave em `~/.dsh/exa-api-key` também funciona.',
      'note.brave': 'Chave em `~/.dsh/brave-api-key` também funciona.',
      'note.firecrawl': 'Sem chave pode falhar atrás de VPN/proxy.',
      'note.kakao': 'No Kakao Developers, abra Platform keys e copie "REST API key".',
      'country.KR': 'Coreia',
      'country.US': 'EUA',
      'country.IL': 'Israel',
      'country.DE': 'Alemanha',
      'owner.tavily': 'adquirida pela Nebius (Países Baixos)',
      'owner.jina': 'adquirida pela Elastic',
      'signup.optional': 'Cadastrar amplia o limite',
      'signup.required': 'Requer cadastro e chave',
      'signup.none': 'Sem cadastro',
      'pick.auto': 'Auto',
      'pick.autoDetail': 'Tenta os motores na ordem da página',
      'pick.korea': 'Coreia (Naver + Kakao)',
      'pick.koreaDetail': 'Busca em Naver e Kakao juntos',
      'pick.koreaReady': 'Naver + Kakao · chaves salvas',
      'pick.koreaNeedsKey': 'Precisa de chave Naver ou Kakao',
      'pick.koreaGroup': 'Coreia por motor',
      'pick.koreaGroupDetail': 'Naver e Kakao listados por motor',
      'pick.koreaSeq': 'Coreia em sequência',
      'pick.koreaSeqDetail': 'Naver primeiro, depois Kakao',
      'pick.placeholder': 'Buscar motor',
      'pick.empty': 'Sem motores',
      'pick.noResults': 'Nenhum motor encontrado',
      'group.auto': 'Automático',
      'group.used': 'No modo auto, em ordem',
      'group.unused': 'Fora do modo auto',
      'group.engines': 'Motores',
      'menu.group': 'Busca',
      'menu.search': 'Busca',
      'menu.searchDetail': 'Só esta solicitação, auto ou motor escolhido',
      'menu.searchHint': '[motor] [max|qtd] <pergunta>',
      'menu.single': 'Só esta solicitação, apenas com {title}',
      'menu.singleHint': '[max|qtd] <pergunta>',
      'menu.attachments': 'Busca não aceita anexos.',
      'menu.failed': 'Não foi possível preparar a busca.',
      'menu.sendFailed': 'Falha ao enviar: {message}',
      'menu.turnOff': 'Desativar busca',
      'menu.turnOffDetail': 'Só este chat · o modelo deixa de ver as ferramentas de busca',
      'menu.turnOn': 'Ativar busca',
      'menu.turnOnDetail': 'Só este chat · volta ao motor que tinha',
      'menu.switchHint': 'Enter para alternar',
      'menu.switchNoQuestion': 'Ativar ou desativar não leva pergunta.',
      'notice.close': 'Fechar aviso',
      'chip.label': 'Busca · {title}',
      'chip.count': '{n} resultados',
      'chip.max': 'máx',
      'toggle.on': 'Busca',
      'toggle.off': 'Busca',
      'toggle.label': 'Busca · {engine}',
      'toggle.title': 'Motor de busca web para este chat',
      'toggle.menu': 'Busca na web neste chat',
      'toggle.offItem': 'Busca desligada',
      'toggle.turnOff': 'Desligar busca neste chat',
      'toggle.turnOn': 'Ligar busca neste chat',
      'toggle.offDetail': 'Só este chat · leitura de URLs continua ativa',
      'toggle.loading': 'Lendo motores',
      'toggle.notPinnable': 'DSH usa o motor de outro plug-in.',
      'toggle.failed': 'Não foi possível alterar',
      orderTitle: 'Ordem automática',
      orderHint: '`/search auto` tenta os motores marcados de cima para baixo.',
      orderReset: 'Ordem padrão',
      orderSaved: 'Salvo.',
      orderFailed: 'Falha ao salvar.',
      orderLoading: 'Lendo ordem…',
      orderUnavailable: 'Ordem ainda indisponível.',
      orderReadOnly: 'Somente leitura.',
      orderEmpty: 'Nenhum motor marcado.',
      moveUp: 'Subir {name}',
      moveDown: 'Descer {name}',
      moved: '{name} agora está em #{n}.',
      keysTitle: 'Chaves e limites',
      countLabel: 'Resultados por busca',
      countRangeHint: '1 a {max} · padrão {def}',
      countCutHint: '1 a {max} · padrão {def} (cortado após retorno)',
      countKeyless: 'até {n} sem chave',
      countKeylessFixed: 'fixo em {n} sem chave',
      'countCost.parallel': 'Com chave >10 resultados: +$1 por 1.000 buscas.',
      'countCost.exa': 'Até 10 incluídos; extras a $1 por 1.000.',
      'countCost.jina': 'Consome tokens (a partir de 10.000).',
      'countCost.firecrawl': '2 créditos a cada 10 resultados.',
      countRange: 'Informe um inteiro de 1 a {max}.',
      countSaved: 'Salvo: {n} resultados.',
      countFailed: 'Falha ao salvar.'
    }

    const ko = {
      title: '검색',
      summary: '엔진 순서와 키예요. 키를 넣으면 한도가 늘고, 일부 엔진은 키가 있어야 써요.',
      engineKeyless: '키 없이 쓰는 엔진: You.com·Parallel·Keenable·Tavily·Firecrawl·Bing',
      engineKeyed: '키가 있어야 쓰는 엔진: Exa·Brave·네이버·카카오(다음)·TinyFish·Jina',
      engineCombined: '묶음 엔진: 한국(네이버+카카오), 아래 세 가지 방식',
      commandsTitle: '이번 검색만 엔진·개수 정하기',
      commandsHint: '대화창에 이렇게 적어요. 개수는 1~100이고, 엔진 최대보다 크면 최대만큼 가져와요.',
      'example.ko': '네이버·카카오를 함께 찾고, 둘 다 찾은 결과를 먼저 보여 줘요',
      'example.koGroup': '네이버·카카오를 함께 찾고, 엔진별로 묶어 보여 줘요',
      'example.koSeq': '네이버로 먼저 찾고, 실패하거나 결과가 없을 때만 카카오를 써요',
      'example.count': '이번 검색만 30개',
      'example.max': '이번 검색만 엔진이 주는 최대만큼',
      webTitle: '웹 검색에 쓰는 엔진',
      webHint: '에이전트의 `web_search`가 쓰는 엔진이에요. DSH 설정의 ‘웹 검색과 가져오기’와 같은 값이라, 어느 쪽에서 바꿔도 다른 쪽에 바로 보여요.',
      webLabel: '웹 검색 엔진',
      webDefault: 'DSH 기본값',
      webMissing: '{id}(지금 등록되지 않음)',
      webSaving: '저장하고 있어요.',
      webSaved: '저장했어요. 웹 검색 엔진: {name}',
      webFailed: '웹 검색 엔진을 저장하지 못했어요. 다시 해 주세요.',
      webReadOnly: '프로필이 이 값을 고정해서 여기서는 바꿀 수 없어요.',
      webLoading: '웹 검색 설정을 읽고 있어요.',
      webUnavailable: '이 DSH 버전에서는 여기서 바꿀 수 없어요. DSH 설정의 ‘웹 검색과 가져오기’에서 바꿔 주세요.',
      description: '자동 엔진이 어떤 엔진을 어떤 순서로 쓸지 고르고, 엔진마다 API 키를 넣을 수 있어요. 키를 비워 두면 키 없이 적은 한도로 검색하고, 키를 넣으면 한도가 늘어요. 가입해야 쓰는 엔진은 키를 넣기 전까지 자동 엔진이 건너뛰어요. 키는 DSH 자격 증명 저장소에 보관되고 다시 표시되지 않으며, 다음 검색부터 적용돼요.',
      checking: '어떤 키가 설정됐는지 확인하는 중이에요…',
      stillChecking: '아직 키 상태를 불러오지 못했어요. 저장은 그대로 할 수 있고, 상태를 읽으면 이 안내는 사라져요.',
      stateKeyed: '키 설정됨',
      statePartial: '일부만 설정됨',
      stateKeyless: '키 없이 쓰는 중',
      stateNeeded: '키 필요',
      stateNone: '키를 쓰지 않아요',
      apiKey: 'API 키',
      apiKeyOptional: 'API 키(선택)',
      clientId: 'Client ID',
      clientSecret: 'Client Secret',
      restApiKey: 'REST API 키',
      storedKey: '저장된 키:',
      storedLabel: '{head}로 시작하고 {tail}로 끝나요',
      storedHidden: '짧아서 모두 가렸어요',
      storedElsewhere: '이 페이지 밖(환경 변수나 .env)에서 설정됐어요',
      placeholder: '키 붙여넣기',
      placeholderOptional: '비워 두면 키 없이 써요',
      save: '저장',
      saving: '저장하는 중…',
      clear: '지우기',
      clearing: '지우는 중…',
      saved: '저장했어요. 다음 검색부터 적용돼요.',
      cleared: '지웠어요.',
      required: '먼저 키를 입력해 주세요.',
      invalid: '키에 쓸 수 없는 문자가 들어 있어요. 확인해 주세요.',
      readOnly: '이 자격 증명 저장소는 읽기 전용이라 여기서는 키를 저장할 수 없어요.',
      failed: '키를 저장하지 못했어요.',
      clearFailed: '키를 지우지 못했어요.',
      getKey: '키 받기',
      quotaFree: '키 없이',
      quotaKeyed: '무료 키',
      pricing: '요금·한도',
      'free.naver': '쓸 수 없어요',
      'keyed.naver': '하루 25,000회(네이버 검색 API 합산)',
      'free.exa': '쓸 수 없어요',
      'keyed.exa': '매달 10달러 크레딧(검색 약 1,400회)',
      'free.brave': '쓸 수 없어요',
      'keyed.brave': '매달 5달러 크레딧(검색 약 1,000회)',
      'free.kakao': '쓸 수 없어요',
      'keyed.kakao': '웹문서 검색 하루 30,000회',
      'free.you': '하루 100회',
      'keyed.you': '가입 $10 + 인증 $90, 60일 동안(약 2만 회)',
      'free.parallel': '개인용 수준(숫자 비공개)',
      'keyed.parallel': '카드 등록 시 매달 $5(약 5,000회)',
      'free.keenable': 'IP당 시간당 1,000회',
      'keyed.keenable': '매달 10만 회',
      'free.tavily': '조금(숫자 비공개)',
      'keyed.tavily': '매달 1,000크레딧(기본 검색 1,000회)',
      'free.tinyfish': '쓸 수 없어요',
      'keyed.tinyfish': '하루 12,000회(분당 30회)',
      'free.jina': '쓸 수 없어요',
      'keyed.jina': '새 키에 1,000만 토큰(약 1,000회)',
      'free.firecrawl': 'IP당 조금(숫자 비공개)',
      'keyed.firecrawl': '매달 1,000크레딧(최대 500회)',
      'free.bing': '정해진 한도 없음, 자주 쓰면 막힐 수 있어요',
      'brief.optional': '키 없이 {free} · 키 넣으면 {keyed}',
      'brief.required': '키 필요 · {keyed}',
      'brief.keyed': '키 설정됨 · {keyed}',
      'brief.none': '키 없음 · 정해진 한도 없음',
      'briefFree.you': '하루 100회',
      'briefFree.parallel': '소량',
      'briefFree.keenable': '시간당 1천 회',
      'briefFree.tavily': '소량',
      'briefFree.firecrawl': '소량',
      'briefKeyed.naver': '하루 2.5만 회',
      'briefKeyed.exa': '월 약 1,400회',
      'briefKeyed.brave': '월 약 1천 회',
      'briefKeyed.kakao': '하루 3만 회',
      'briefKeyed.you': '60일 약 2만 회',
      'briefKeyed.parallel': '월 약 5천 회',
      'briefKeyed.keenable': '월 10만 회',
      'briefKeyed.tavily': '월 1천 회',
      'briefKeyed.tinyfish': '하루 1.2만 회',
      'briefKeyed.jina': '가입 때 약 1천 회',
      'briefKeyed.firecrawl': '월 500회',
      'note.naver': '2026-07-31부터 새 키는 NAVER API HUB(네이버 클라우드)에서 받아요.',
      'note.exa': '`~/.dsh/exa-api-key` 파일에 넣은 키도 읽어요.',
      'note.brave': '`~/.dsh/brave-api-key` 파일에 넣은 키도 읽어요.',
      'note.firecrawl': '키 없이 쓰면 VPN·프록시에서 막힐 수 있어요.',
      'note.kakao': '카카오 디벨로퍼스에서 앱 → 플랫폼 키 페이지의 "REST API 키"를 복사해 넣어요. 어드민 키·JavaScript 키·네이티브 앱 키는 쓰지 않아요.',
      'country.KR': '한국',
      'country.US': '미국',
      'country.IL': '이스라엘',
      'country.DE': '독일',
      'owner.tavily': '네덜란드 Nebius가 인수',
      'owner.jina': 'Elastic이 인수',
      'signup.optional': '가입하고 키를 넣으면 한도가 늘어요',
      'signup.required': '가입하고 키를 넣어야 써요',
      'signup.none': '가입하지 않아도 돼요',
      'pick.auto': '자동',
      'pick.autoDetail': '플러그인 페이지에서 정한 순서로 써요',
      'pick.korea': '한국(네이버+카카오)',
      'pick.koreaDetail': '네이버와 카카오를 함께 검색해요',
      'pick.koreaReady': '네이버·카카오 함께 · 넣은 키로 검색',
      'pick.koreaNeedsKey': '네이버나 카카오 키가 필요해요',
      'pick.koreaGroup': '한국 엔진별',
      'pick.koreaGroupDetail': '네이버·카카오 함께 · 엔진별로 묶어 보여 줘요',
      'pick.koreaSeq': '한국 차례로',
      'pick.koreaSeqDetail': '네이버 먼저 · 없으면 카카오',
      'pick.placeholder': '엔진 찾기',
      'pick.empty': '엔진이 없어요',
      'pick.noResults': '맞는 엔진이 없어요',
      'group.auto': '자동',
      'group.used': '자동에 쓰는 순서',
      'group.unused': '자동에서 뺀 엔진',
      'group.engines': '엔진',
      'menu.group': '검색',
      'menu.search': '검색',
      'menu.searchDetail': '이번 요청만 자동이나 다음에 고르는 엔진으로 검색해요',
      'menu.searchHint': '[엔진] [max|개수] <질문>',
      'menu.single': '이번 요청만 {title}로 검색해요',
      'menu.singleHint': '[max|개수] <질문>',
      'menu.attachments': '검색 줄에는 첨부를 붙일 수 없어요. 첨부를 빼거나 검색 줄 없이 보내 주세요.',
      'menu.failed': '검색을 준비하지 못했어요. 다시 해 주세요.',
      'menu.sendFailed': '검색을 보내지 못했어요: {message}',
      'menu.turnOff': '검색 끄기',
      'menu.turnOffDetail': '이 대화만 · 모델이 검색 도구를 보지 않아요',
      'menu.turnOn': '검색 켜기',
      'menu.turnOnDetail': '이 대화만 · 전에 쓰던 엔진으로 돌아가요',
      'menu.switchHint': 'Enter로 바꿔요',
      'menu.switchNoQuestion': '켜기·끄기에는 질문을 붙일 수 없어요.',
      'notice.close': '안내 닫기',
      'chip.label': '검색 · {title}',
      'chip.count': '{n}개',
      'chip.max': '최대',
      'toggle.on': '검색',
      'toggle.off': '검색',
      'toggle.label': '검색 · {engine}',
      'toggle.title': '이 대화의 웹 검색 엔진',
      'toggle.menu': '이 대화의 웹 검색',
      'toggle.offItem': '검색 끄기',
      'toggle.turnOff': '이 대화의 검색 끄기',
      'toggle.turnOn': '이 대화의 검색 다시 켜기',
      'toggle.offDetail': '이 대화만 · 주소를 준 페이지 읽기는 그대로 돼요',
      'toggle.loading': '엔진을 읽는 중이에요',
      'toggle.notPinnable': 'DSH 웹 검색이 다른 플러그인의 엔진을 쓰고 있어 여기서 고른 엔진이 적용되지 않아요. 이 플러그인 페이지에서 웹 검색 엔진을 바꿔 주세요.',
      'toggle.failed': '검색을 바꾸지 못했어요',
      orderTitle: '자동 엔진 순서',
      orderHint: '자동 엔진(`/search auto`)은 체크한 엔진을 위에서부터 차례로 써요. 체크를 끈 엔진은 자동에서 빠지지만, 이름으로 고르면 쓸 수 있어요.',
      orderReset: '기본 순서로',
      orderSaved: '저장했어요. 다음 검색부터 적용돼요.',
      orderFailed: '순서를 저장하지 못했어요.',
      orderLoading: '순서를 읽는 중이에요…',
      orderUnavailable: '아직 순서 설정을 읽지 못했어요. 플러그인을 막 고쳤다면 DSH를 다시 켜 주세요.',
      orderReadOnly: '설정이 읽기 전용이라 여기서 순서를 바꿀 수 없어요.',
      orderEmpty: '체크한 엔진이 없어서 자동 엔진이 검색하지 않아요.',
      moveUp: '{name} 위로',
      moveDown: '{name} 아래로',
      moved: '{name}: {n}번째로 옮겼어요.',
      keysTitle: '엔진별 키와 한도',
      countLabel: '가져올 결과 수',
      countRangeHint: '1~{max}개 · 기본 {def}개',
      countCutHint: '1~{max}개 · 기본 {def}개(API에 개수 설정이 없어 받은 뒤 잘라요)',
      countKeyless: '키 없이는 최대 {n}개',
      countKeylessFixed: '키 없이는 {n}개로 정해져 있어요',
      'countCost.parallel': '키를 넣고 10개를 넘기면 1,000번 검색마다 $1이 더 붙어요.',
      'countCost.exa': '10개까지는 기본 요금이고, 넘는 결과는 1천 개당 1달러가 더 붙어요.',
      'countCost.jina': '검색마다 토큰을 써요(1만 토큰부터).',
      'countCost.firecrawl': '결과 10개마다 2크레딧을 써요.',
      countRange: '1부터 {max}까지 정수로 넣어 주세요.',
      countSaved: '저장했어요. 다음 검색부터 {n}개를 가져와요.',
      countFailed: '개수를 저장하지 못했어요.'
    }

    const DICTIONARIES = { en, zh, ko, ja, es, fr, de, ru, pt }

    const color = {
      primary: 'var(--dsw-alias-label-primary, #111827)',
      secondary: 'var(--dsw-alias-label-secondary, #374151)',
      tertiary: 'var(--dsw-alias-label-tertiary, #4b5563)',
      border: 'var(--dsw-alias-border-secondary, #d1d5db)',
      divider: 'var(--dsw-alias-border-tertiary, #e5e7eb)',
      base: 'var(--dsw-alias-bg-base, #fff)',
      brand: 'var(--dsw-alias-brand-primary, #2563eb)',
      link: 'var(--dsw-alias-link, #2563eb)',
      success: 'var(--dsw-alias-label-success, #15803d)',
      danger: 'var(--dsw-alias-label-danger, #b91c1c)',
      // A tint of the text colour, so the chip shows on any DSH background in both themes.
      codeBg: 'color-mix(in srgb, currentColor 10%, transparent)'
    }

    const styles = {
      card: { display: 'grid', gap: 12, maxWidth: 640, wordBreak: 'keep-all', overflowWrap: 'anywhere' },
      intro: { margin: 0, fontSize: 13, lineHeight: 1.6, color: color.secondary },
      engineList: { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 2 },
      exampleList: { margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 },
      code: {
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '0.92em',
        padding: '1px 4px',
        borderRadius: 4,
        background: color.codeBg,
        color: color.primary,
        whiteSpace: 'nowrap'
      },
      listLine: { margin: 0, fontSize: 13, lineHeight: 1.6, color: color.secondary, textWrap: 'pretty', wordBreak: 'keep-all', overflowWrap: 'anywhere' },
      hint: { margin: 0, fontSize: 12, lineHeight: 1.5, color: color.tertiary, textWrap: 'pretty' },
      meta: { margin: 0, fontSize: 12, lineHeight: 1.5, fontWeight: 500, color: color.secondary, textWrap: 'balance' },
      row: { display: 'grid', gap: 8, paddingTop: 12, borderTop: `1px solid ${color.divider}` },
      head: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 24 },
      name: { margin: 0, fontSize: 14, fontWeight: 600, lineHeight: '24px', color: color.primary, whiteSpace: 'nowrap' },
      label: { fontSize: 13, fontWeight: 500, color: color.primary },
      input: {
        width: '100%',
        boxSizing: 'border-box',
        minHeight: 44,
        padding: '8px 12px',
        borderRadius: 8,
        // The field edge uses the tertiary label colour: the DSH border tokens are
        // decorative and can fall under the 3:1 a form field needs (WCAG 1.4.11).
        border: `1px solid ${color.tertiary}`,
        background: color.base,
        color: color.primary,
        fontSize: 16
      },
      buttons: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, maxWidth: 320 },
      link: { display: 'inline-flex', alignItems: 'center', minHeight: 44, minWidth: 44, color: color.link, fontSize: 13 },
      links: { display: 'flex', flexWrap: 'wrap', columnGap: 20, rowGap: 4 },
      section: { display: 'grid', gap: 8 },
      srOnly: { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)', whiteSpace: 'nowrap', border: 0 },
      masked: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: color.secondary, overflowWrap: 'anywhere', wordBreak: 'break-all' },
      countRow: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 4 },
      sectionTitle: { margin: '8px 0 0', fontSize: 15, fontWeight: 600, lineHeight: '24px', color: color.primary },
      quota: { display: 'grid', gridTemplateColumns: 'max-content minmax(0, 1fr)', columnGap: 12, rowGap: 2, margin: 0, fontSize: 12, lineHeight: 1.5 },
      quotaTerm: { fontWeight: 500, color: color.secondary },
      quotaValue: { margin: 0, color: color.tertiary, textWrap: 'pretty' },
      orderList: { display: 'grid', gap: 4, maxWidth: 420, margin: 0, padding: 0, listStyle: 'none' },
      orderRow: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 44px 44px', alignItems: 'center', gap: 8 },
      orderLabel: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, minHeight: 44, fontSize: 14, color: color.primary, cursor: 'pointer' },
      orderBox: { width: 18, height: 18, margin: 0, flex: 'none', accentColor: color.brand, cursor: 'pointer' },
      orderRank: { display: 'inline-block', minWidth: '1.5em', color: color.tertiary, fontVariantNumeric: 'tabular-nums' },
      move: { width: 44, height: 44, padding: 0, display: 'inline-grid', placeItems: 'center', borderRadius: 8, border: `1px solid ${color.border}`, background: color.base, color: color.primary, fontSize: 16, lineHeight: 1 }
    }

    function chipStyle(tone) {
      const tint = tone === 'success' ? color.success : tone === 'danger' ? color.danger : color.tertiary
      return {
        flex: 'none',
        padding: '2px 10px',
        borderRadius: 999,
        border: `1px solid ${tint}`,
        color: tint,
        fontSize: 12,
        lineHeight: '18px',
        whiteSpace: 'nowrap'
      }
    }

    function buttonStyle(kind, disabled) {
      const primary = kind === 'primary'
      return {
        minHeight: 44,
        padding: '0 14px',
        borderRadius: 8,
        border: primary ? 'none' : `1px solid ${color.border}`,
        background: primary ? color.brand : color.base,
        color: primary ? '#fff' : color.primary,
        fontSize: 14,
        whiteSpace: 'nowrap',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.55 : 1
      }
    }

    function messageStyle(tone) {
      if (tone === 'success') return { ...styles.hint, color: color.success }
      if (tone === 'danger') return { ...styles.hint, color: color.danger }
      return styles.hint
    }

    /** Engine state from the credential description. */
    function engineState(engine, info) {
      if (engine.mode === 'none') return { key: 'stateNone', tone: 'muted' }
      if (info === null) return null
      const set = engine.refs.filter((ref) => info[ref]?.configured === true).length
      if (set === engine.refs.length) return { key: 'stateKeyed', tone: 'success' }
      if (set > 0) return { key: 'statePartial', tone: 'danger' }
      return engine.mode === 'required' ? { key: 'stateNeeded', tone: 'danger' } : { key: 'stateKeyless', tone: 'muted' }
    }

    /** The site a link opens, without a leading "www.", so similar pages are told apart. */
    function hostOf(link) {
      try {
        return new URL(link).hostname.replace(/^www\./, '')
      } catch {
        return ''
      }
    }

    /** Fill `{name}` placeholders in a dictionary string. */
    function fill(text, values) {
      return String(text).replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? ''))
    }

    /** The flag emoji of an ISO 3166 country code, from its regional indicator letters. */
    function flagOf(code) {
      return String.fromCodePoint(...[...code].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65))
    }

    /** "🇰🇷 Korea", or "🇮🇱 Israel (acquired by …)" with the owner note when `full`. */
    function originText(engine, t, full = true) {
      const country = t(`country.${engine.country}`)
      const named = full && engine.owner ? `${country}(${t(`owner.${engine.id}`)})` : country
      return `${flagOf(engine.country)} ${named}`
    }

    function signupText(engine, t) {
      return t(`signup.${engine.mode}`)
    }

    /** The picker's one-line quota: keyless and keyed limits, or the keyed one once a key is set. */
    function briefText(engine, state, t) {
      if (engine.mode === 'none') return t('brief.none')
      const keyed = t(`briefKeyed.${engine.id}`)
      if (state?.key === 'stateKeyed') return fill(t('brief.keyed'), { keyed })
      if (engine.mode === 'required') return fill(t('brief.required'), { keyed })
      return fill(t('brief.optional'), { free: t(`briefFree.${engine.id}`), keyed })
    }

    /**
     * The engines of 1.1, before Exa and Brave joined; the same list as
     * LEGACY_KNOWN_ENGINES in search-core.js.
     */
    const LEGACY_KNOWN = ['you', 'parallel', 'keenable', 'tavily', 'tinyfish', 'jina', 'firecrawl', 'naver', 'kakao', 'bing']

    /**
     * Known engine ids, each once, in the given order. Engines that did not
     * exist when the order was saved (`known`) join it at their default place,
     * the same way the server reads it (normalizeOrder in search-core.js).
     */
    function cleanOrder(raw, known) {
      if (!Array.isArray(raw)) return DEFAULT_ORDER.slice()
      const order = [...new Set(raw.map((id) => String(id).trim()))].filter((id) => ENGINE_BY_ID.has(id))
      if (raw.length === 0) return order
      const seen = new Set(Array.isArray(known) && known.length > 0 ? known.map((id) => String(id).trim()) : LEGACY_KNOWN)
      for (const [index, id] of DEFAULT_ORDER.entries()) {
        if (seen.has(id) || order.includes(id)) continue
        const next = DEFAULT_ORDER.slice(index + 1).find((other) => order.includes(other))
        order.splice(next === undefined ? order.length : order.indexOf(next), 0, id)
      }
      return order
    }

    /** Per-engine result counts as saved: whole numbers of 1 or more, known engines only. */
    function cleanCounts(raw) {
      const counts = {}
      if (raw === null || typeof raw !== 'object') return counts
      for (const [id, value] of Object.entries(raw)) {
        if (ENGINE_BY_ID.has(id) && Number.isInteger(value) && value >= 1) counts[id] = value
      }
      return counts
    }

    /** The count an engine uses: the saved one within its bounds, else the default. */
    function countOf(engine, counts) {
      const saved = counts?.[engine.id]
      return Number.isInteger(saved) && saved >= 1 ? Math.min(saved, engine.results.max) : Math.min(DEFAULT_COUNT, engine.results.max)
    }

    /**
     * Read this entry's settings: the automatic engine's order and the
     * per-engine result counts. Returns null when the Host has no settings
     * service or no such namespace.
     */
    async function readSettings(settings) {
      if (!settings || typeof settings.describe !== 'function') return null
      const response = await settings.describe()
      if (!response?.ok) return null
      const namespaces = Array.isArray(response.value?.namespaces) ? response.value.namespaces : []
      const own = namespaces.find((entry) => String(entry?.ns) === SETTINGS_NS && Array.isArray(entry?.value?.autoOrder)) ??
        namespaces.find((entry) => Array.isArray(entry?.value?.autoOrder) && Array.isArray(entry?.value?.providers))
      if (own === undefined) return null
      return {
        ns: String(own.ns),
        revision: own.revision,
        writable: response.value?.writable !== false,
        order: cleanOrder(own.value.autoOrder, own.value.autoKnown),
        counts: cleanCounts(own.value.counts)
      }
    }

    /**
     * The card's view of this entry's settings, shared by the order list and
     * the count fields. Writes run one at a time; each reads the latest
     * revision first and builds its patch from that read, so two sections
     * saving close together do not undo each other.
     */
    function useBundleSettings(settings) {
      const [snapshot, setSnapshot] = React.useState(null)
      const [failed, setFailed] = React.useState(false)
      const [queue] = React.useState(() => ({ tail: Promise.resolve() }))

      React.useEffect(() => {
        let alive = true
        let timer
        const started = Date.now()
        const attempt = async () => {
          if (!alive) return
          let next = null
          try {
            next = await readSettings(settings)
          } catch {}
          if (!alive) return
          if (next !== null) {
            setSnapshot(next)
            setFailed(false)
            return
          }
          if (Date.now() - started < READY_TIMEOUT_MS) timer = setTimeout(attempt, RETRY_DELAY_MS)
          else setFailed(true)
        }
        attempt()
        return () => {
          alive = false
          clearTimeout(timer)
        }
      }, [settings])

      /** Save `patchFor(latest)`; resolves once saved and re-read, rejects with the Host's message. */
      const write = (patchFor) => {
        const run = queue.tail.then(async () => {
          if (typeof settings?.update !== 'function') throw new Error('')
          const latest = await readSettings(settings)
          if (latest === null) throw new Error('')
          try {
            const response = await settings.update(latest.ns, patchFor(latest), latest.revision)
            if (response && response.ok === false) throw new Error(response.error?.message ?? '')
          } finally {
            // Show what was saved, or what someone else saved meanwhile.
            const after = await readSettings(settings).catch(() => null)
            if (after !== null) setSnapshot(after)
          }
        })
        queue.tail = run.catch(() => {})
        return run
      }

      return { snapshot, failed, write }
    }

    /**
     * What the card says about a stored key. The Host's file store sends a
     * masked preview (first five and last four characters, the rest as •; all
     * • when the key is too short to show any); the key itself never reaches
     * the card.
     */
    function storedKeyView(view, t) {
      if (view?.configured !== true) return null
      const masked = typeof view.masked === 'string' && view.masked !== '' ? view.masked : null
      if (masked === null) return { text: t('storedElsewhere'), label: t('storedElsewhere') }
      const head = masked.match(/^[^•]*/)[0]
      const tail = masked.match(/[^•]*$/)[0]
      const label = head === '' && tail === '' ? t('storedHidden') : fill(t('storedLabel'), { head, tail })
      return { text: masked, label, mono: true }
    }

    function fieldLabel(engine, index, t) {
      if (engine.id === 'naver') return index === 0 ? t('clientId') : t('clientSecret')
      if (engine.id === 'kakao') return t('restApiKey')
      return engine.mode === 'optional' ? t('apiKeyOptional') : t('apiKey')
    }

    /** "1~100 · default 10", with the keyless bound and a note when the API takes no count. */
    function countHint(engine, t) {
      const { max, keylessMax, param, keylessParam } = engine.results
      const parts = [fill(t(param ? 'countRangeHint' : 'countCutHint'), { max, def: Math.min(DEFAULT_COUNT, max) })]
      if (keylessMax !== undefined) parts.push(fill(t(keylessParam === false ? 'countKeylessFixed' : 'countKeyless'), { n: keylessMax }))
      return parts.join(' · ')
    }

    /**
     * How many results this engine fetches. Saved when the field is left or
     * Enter is pressed; the engine's own maximum is shown next to it.
     */
    function CountField({ engine, store, t }) {
      const saved = store.snapshot === null ? null : countOf(engine, store.snapshot.counts)
      const [draft, setDraft] = React.useState(null)
      const [message, setMessage] = React.useState(null)
      const inputId = `dsh-search-${engine.id}-count`
      const hintId = `${inputId}-hint`
      const { max } = engine.results
      const shown = draft ?? (saved === null ? '' : String(saved))
      const locked = store.snapshot === null || !store.snapshot.writable

      const commit = async () => {
        if (draft === null) return
        const value = Number(draft.trim())
        if (!Number.isInteger(value) || value < 1 || value > max) {
          setMessage({ tone: 'danger', text: fill(t('countRange'), { max }) })
          return
        }
        if (value === saved) {
          setDraft(null)
          return
        }
        setMessage(null)
        try {
          await store.write((latest) => ({ counts: { ...latest.counts, [engine.id]: value } }))
          setDraft(null)
          setMessage({ tone: 'success', text: fill(t('countSaved'), { n: value }) })
        } catch (error) {
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          setMessage({ tone: 'danger', text: detail ? `${t('countFailed')} (${detail})` : t('countFailed') })
        }
      }

      return h(
        'div',
        { style: { display: 'grid', gap: 4 } },
        h('label', { htmlFor: inputId, style: styles.label }, t('countLabel')),
        h(
          'div',
          { style: styles.countRow },
          h('input', {
            id: inputId,
            type: 'number',
            inputMode: 'numeric',
            min: 1,
            max,
            step: 1,
            value: shown,
            disabled: locked,
            'aria-describedby': hintId,
            onChange: (event) => setDraft(event.target.value),
            onBlur: commit,
            onKeyDown: (event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                commit()
              }
            },
            style: { ...styles.input, width: 112 }
          }),
          h('span', { id: hintId, style: styles.hint }, countHint(engine, t))
        ),
        engine.costNote ? h('p', { style: styles.hint }, t(`countCost.${engine.id}`)) : null,
        h('div', { role: 'status', 'aria-live': 'polite' }, message === null ? null : h('p', { style: messageStyle(message.tone) }, message.text))
      )
    }

    function EngineRow({ engine, info, writable, credentials, store, t, onChanged }) {
      const [drafts, setDrafts] = React.useState(() => engine.refs.map(() => ''))
      const [busy, setBusy] = React.useState(null)
      const [message, setMessage] = React.useState(null)
      const state = engineState(engine, info)
      const headingId = `dsh-search-${engine.id}-name`
      const anyConfigured = info !== null && engine.refs.some((ref) => info[ref]?.configured === true)

      const save = async () => {
        const entries = engine.refs.map((ref, index) => [ref, drafts[index].trim()]).filter(([, value]) => value !== '')
        if (entries.length === 0) return setMessage({ tone: 'danger', text: t('required') })
        if (entries.some(([, value]) => !/^[\x21-\x7E]+$/.test(value))) return setMessage({ tone: 'danger', text: t('invalid') })
        if (!credentials || typeof credentials.set !== 'function') return setMessage({ tone: 'danger', text: t('readOnly') })
        setBusy('save')
        setMessage(null)
        try {
          for (const [ref, value] of entries) {
            const response = await credentials.set(ref, value)
            if (response && response.ok === false) throw new Error(response.message ?? '')
          }
          setDrafts(engine.refs.map(() => ''))
          setMessage({ tone: 'success', text: t('saved') })
          onChanged()
        } catch (error) {
          // The host's own message is not translated: lead with the translated one, keep the detail after it.
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          setMessage({ tone: 'danger', text: detail ? `${t('failed')} (${detail})` : t('failed') })
        } finally {
          setBusy(null)
        }
      }

      const clear = async () => {
        if (!credentials || typeof credentials.unset !== 'function') return setMessage({ tone: 'danger', text: t('readOnly') })
        setBusy('clear')
        setMessage(null)
        try {
          for (const ref of engine.refs) {
            if (info !== null && info[ref]?.configured !== true) continue
            const response = await credentials.unset(ref)
            if (response && response.ok === false) throw new Error(response.message ?? '')
          }
          setMessage({ tone: 'success', text: t('cleared') })
          onChanged()
        } catch (error) {
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          setMessage({ tone: 'danger', text: detail ? `${t('clearFailed')} (${detail})` : t('clearFailed') })
        } finally {
          setBusy(null)
        }
      }

      const hasDraft = drafts.some((value) => value.trim() !== '')
      const saveDisabled = busy !== null || !writable || !hasDraft
      const clearDisabled = busy !== null || !writable || !anyConfigured

      return h(
        'section',
        { style: styles.row, 'aria-labelledby': headingId },
        h(
          'div',
          { style: styles.head },
          h('h4', { id: headingId, style: styles.name }, engine.name),
          state === null ? null : h('span', { style: chipStyle(state.tone) }, t(state.key))
        ),
        h('p', { style: styles.meta }, `${originText(engine, t)} · ${signupText(engine, t)}`),
        h(
          'dl',
          { style: styles.quota },
          h('dt', { style: styles.quotaTerm }, t('quotaFree')),
          h('dd', { style: styles.quotaValue }, t(`free.${engine.id}`)),
          ...(engine.mode === 'none' ? [] : [
            h('dt', { key: 'kt', style: styles.quotaTerm }, t('quotaKeyed')),
            h('dd', { key: 'kv', style: styles.quotaValue }, t(`keyed.${engine.id}`))
          ])
        ),
        engine.note ? h('p', { style: styles.hint }, rich(t(`note.${engine.id}`))) : null,
        h(CountField, { engine, store, t }),
        ...engine.refs.map((ref, index) => {
          const inputId = `dsh-search-${ref.toLowerCase()}`
          return h(
            'div',
            { key: ref, style: { display: 'grid', gap: 4 } },
            h('label', { htmlFor: inputId, style: styles.label }, fieldLabel(engine, index, t)),
            h('input', {
              id: inputId,
              type: 'password',
              autoComplete: 'new-password',
              spellCheck: false,
              value: drafts[index],
              placeholder: engine.mode === 'optional' ? t('placeholderOptional') : t('placeholder'),
              disabled: busy !== null || !writable,
              onChange: (event) => {
                const next = drafts.slice()
                next[index] = event.target.value
                setDrafts(next)
              },
              style: styles.input
            }),
            (() => {
              const stored = storedKeyView(info?.[ref], t)
              if (stored === null) return null
              return h(
                'p',
                { style: styles.hint },
                `${t('storedKey')} `,
                // Screen readers hear "starts with … ends with …" instead of a run of bullets.
                stored.mono ? h('span', { style: styles.masked, 'aria-hidden': 'true' }, stored.text) : stored.text,
                stored.mono ? h('span', { style: styles.srOnly }, stored.label) : null
              )
            })()
          )
        }),
        engine.refs.length === 0
          ? null
          : h(
            'div',
            { style: styles.buttons },
            h('button', { type: 'button', onClick: save, disabled: saveDisabled, style: buttonStyle('primary', saveDisabled) }, busy === 'save' ? t('saving') : t('save')),
            h('button', { type: 'button', onClick: clear, disabled: clearDisabled, style: buttonStyle('secondary', clearDisabled) }, busy === 'clear' ? t('clearing') : t('clear'))
          ),
        // Always present so screen readers hear the result of Save and Clear (WCAG 4.1.3).
        h('div', { role: 'status', 'aria-live': 'polite' }, message === null ? null : h('p', { style: messageStyle(message.tone) }, message.text)),
        engine.keyLink || engine.priceLink
          ? h(
            'div',
            { style: styles.links },
            engine.keyLink
              ? h('a', { href: engine.keyLink, target: '_blank', rel: 'noreferrer', style: styles.link, 'aria-label': `${t('getKey')}: ${engine.name}, ${hostOf(engine.keyLink)}` }, `${t('getKey')} · ${hostOf(engine.keyLink)} ↗`)
              : null,
            engine.priceLink
              ? h('a', { href: engine.priceLink, target: '_blank', rel: 'noreferrer', style: styles.link, 'aria-label': `${t('pricing')}: ${engine.name}, ${hostOf(engine.priceLink)}` }, `${t('pricing')} · ${hostOf(engine.priceLink)} ↗`)
              : null
          )
          : null
      )
    }

    /**
     * Which engines the automatic engine uses and in what order. Checked
     * engines are listed first in their order; unchecked ones follow in the
     * default order. Every change is saved at once, fenced by the revision of
     * the last read so a change made elsewhere is not overwritten.
     */
    function AutoOrderSection({ store, t }) {
      const [pending, setPending] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [message, setMessage] = React.useState(null)
      const [focusId, setFocusId] = React.useState(null)
      const snapshot = store.snapshot

      // Moving a row moves its DOM node, which drops focus; put it back on the same control.
      React.useEffect(() => {
        if (focusId === null || typeof document === 'undefined') return
        document.getElementById(focusId)?.focus?.()
        setFocusId(null)
      }, [focusId])

      const titleId = 'dsh-search-order-title'
      const header = h(
        'div',
        { style: { display: 'grid', gap: 4 } },
        h('h3', { id: titleId, style: styles.sectionTitle }, t('orderTitle')),
        h('p', { style: styles.hint }, rich(t('orderHint')))
      )
      if (snapshot === null) {
        return h('section', { style: styles.section, 'aria-labelledby': titleId }, header,
          h('p', { role: 'status', style: styles.hint }, store.failed ? t('orderUnavailable') : t('orderLoading')))
      }

      // While a save runs the list shows the new order at once.
      const order = pending ?? snapshot.order
      const rest = DEFAULT_ORDER.filter((id) => !order.includes(id))
      // Controls stay enabled while a save runs (a disabled control drops focus);
      // the handlers ignore clicks until it lands.
      const locked = !snapshot.writable
      const isDefault = order.length === DEFAULT_ORDER.length && order.every((id, index) => id === DEFAULT_ORDER[index])

      const save = async (next, announce) => {
        setPending(next)
        setBusy(true)
        setMessage(null)
        try {
          // `autoKnown` records which engines existed, so a later one is not read as unchecked.
          await store.write(() => ({ autoOrder: next, autoKnown: DEFAULT_ORDER.slice() }))
          setMessage({ tone: 'success', text: announce ? `${announce} ${t('orderSaved')}` : t('orderSaved') })
        } catch (error) {
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          setMessage({ tone: 'danger', text: detail ? `${t('orderFailed')} (${detail})` : t('orderFailed') })
        } finally {
          setPending(null)
          setBusy(false)
        }
      }

      const toggle = (id) => {
        if (busy) return
        // The row moves between the checked and unchecked parts; keep focus on its box.
        setFocusId(`dsh-search-order-${id}`)
        const next = order.includes(id) ? order.filter((other) => other !== id) : [...order, id]
        save(next)
      }
      const move = (id, step) => {
        if (busy) return
        const from = order.indexOf(id)
        const to = from + step
        if (from < 0 || to < 0 || to >= order.length) return
        const next = order.slice()
        next.splice(from, 1)
        next.splice(to, 0, id)
        // Keep focus on the arrow pressed, or on the other arrow once this one reaches the end.
        const edge = (step < 0 && to === 0) || (step > 0 && to === next.length - 1)
        setFocusId(`dsh-search-order-${id}-${(step < 0) !== edge ? 'up' : 'down'}`)
        save(next, fill(t('moved'), { name: ENGINE_BY_ID.get(id).name, n: to + 1 }))
      }

      const row = (id, rank) => {
        const engine = ENGINE_BY_ID.get(id)
        const checked = rank > 0
        const boxId = `dsh-search-order-${id}`
        const arrow = (step, label, glyph, disabled) => h('button', {
          type: 'button',
          id: `${boxId}-${step < 0 ? 'up' : 'down'}`,
          'aria-label': fill(t(label), { name: engine.name }),
          disabled,
          onClick: () => move(id, step),
          style: { ...styles.move, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.4 : 1 }
        }, h('span', { 'aria-hidden': 'true' }, glyph))
        return h(
          'li',
          { key: id, style: styles.orderRow },
          h(
            'label',
            { htmlFor: boxId, style: { ...styles.orderLabel, color: checked ? color.primary : color.tertiary } },
            h('input', { id: boxId, type: 'checkbox', checked, disabled: locked, onChange: () => toggle(id), style: styles.orderBox }),
            h('span', { style: styles.orderRank, 'aria-hidden': 'true' }, checked ? `${rank}.` : ''),
            h('span', { 'aria-hidden': 'true' }, flagOf(engine.country)),
            h('span', { style: { whiteSpace: 'nowrap' } }, engine.name)
          ),
          checked ? arrow(-1, 'moveUp', '↑', locked || rank === 1) : h('span', { 'aria-hidden': 'true' }),
          checked ? arrow(1, 'moveDown', '↓', locked || rank === order.length) : h('span', { 'aria-hidden': 'true' })
        )
      }

      return h(
        'section',
        { style: styles.section, 'aria-labelledby': titleId },
        header,
        snapshot.writable ? null : h('p', { style: styles.hint }, t('orderReadOnly')),
        h('ol', { style: styles.orderList }, ...order.map((id, index) => row(id, index + 1)), ...rest.map((id) => row(id, 0))),
        order.length === 0 ? h('p', { style: messageStyle('danger') }, t('orderEmpty')) : null,
        h(
          'div',
          { style: { ...styles.buttons, gridTemplateColumns: 'minmax(0, 1fr)', maxWidth: 156 } },
          h('button', { type: 'button', onClick: () => { if (!busy) save(DEFAULT_ORDER.slice()) }, disabled: locked || isDefault, style: buttonStyle('secondary', locked || isDefault) }, t('orderReset'))
        ),
        h('div', { role: 'status', 'aria-live': 'polite' }, message === null ? null : h('p', { style: messageStyle(message.tone) }, message.text))
      )
    }

    /** The settings section DSH's Web search and fetch page also edits; its `searchProvider` picks web_search's engine. */
    const WEB_NS = 'web'
    const WEB_FIELD = 'searchProvider'
    /**
     * DSH's own search providers, which carry no title: DSH names them from its
     * page dictionary and lists them first, in this order. The card does the same.
     */
    const OFFICIAL_SEARCH = [['deepseek-search-api', 'providerDeepSeek'], ['deepseek-official', 'providerLegacy']]
    const WEB_PAGE_NS = 'settings.webSearch'

    /**
     * A small store for the Host services the web search section needs, which
     * an older Host may not have: the shared settings form of `web` (the same
     * mirror and write queue DSH's own page uses, so each page sees the other's
     * change at once) and the web provider list.
     */
    function createWebBridge() {
      let current = null
      const listeners = new Set()
      return {
        get: () => current,
        set(next) {
          current = next
          for (const listener of listeners) listener()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        }
      }
    }

    function useStore(subscribe, read) {
      const [value, setValue] = React.useState(read)
      React.useEffect(() => {
        setValue(read)
        return subscribe(() => setValue(read))
      }, [subscribe, read])
      return value
    }

    /**
     * Which engine web_search uses, read from and written to the `web` section.
     * Picking the value the profile composes (or "DSH default") clears this
     * page's override, as DSH's own page does.
     */
    function WebSearchSection({ bridge, t }) {
      const services = useStore(bridge.subscribe, bridge.get)
      const form = services?.form
      const read = React.useCallback(() => (form ? form.getSnapshot() : null), [form])
      const subscribe = React.useCallback((listener) => (form ? form.subscribe(listener) : () => {}), [form])
      const snapshot = useStore(subscribe, read)
      const [providers, setProviders] = React.useState(null)
      const [message, setMessage] = React.useState(null)
      const [busy, setBusy] = React.useState(false)

      React.useEffect(() => {
        if (!services) return undefined
        let alive = true
        const load = async () => {
          try {
            const response = await services.listProviders()
            if (alive) setProviders(response?.ok && Array.isArray(response.value?.search) ? response.value.search : [])
          } catch {
            if (alive) setProviders([])
          }
        }
        load()
        const off = services.onProvidersChanged?.(load)
        return () => {
          alive = false
          if (typeof off === 'function') off()
        }
      }, [services])

      const titleId = 'dsh-search-web-title'
      const selectId = 'dsh-search-web-select'
      const header = h(
        'div',
        { style: { display: 'grid', gap: 4 } },
        h('h3', { id: titleId, style: styles.sectionTitle }, t('webTitle')),
        h('p', { style: styles.hint }, rich(t('webHint')))
      )
      if (!services) return h('section', { style: styles.section, 'aria-labelledby': titleId }, header, h('p', { style: styles.hint }, t('webUnavailable')))
      if (snapshot === null || snapshot.status === 'loading' || providers === null) {
        return h('section', { style: styles.section, 'aria-labelledby': titleId }, header, h('p', { role: 'status', style: styles.hint }, t('webLoading')))
      }
      if (snapshot.status === 'unavailable') return h('section', { style: styles.section, 'aria-labelledby': titleId }, header, h('p', { style: styles.hint }, t('webUnavailable')))

      const base = snapshot.base && typeof snapshot.base === 'object' ? snapshot.base[WEB_FIELD] : undefined
      const current = typeof snapshot.value?.[WEB_FIELD] === 'string' ? snapshot.value[WEB_FIELD] : ''
      const official = new Map(OFFICIAL_SEARCH)
      const titleOf = (id) => {
        const key = official.get(id)
        const named = key === undefined ? undefined : services.pageText?.(key)
        if (typeof named === 'string' && named !== '' && named !== key) return named
        return providers.find((provider) => provider.id === id)?.title ?? id
      }
      const ordered = [
        ...OFFICIAL_SEARCH.flatMap(([id]) => providers.filter((provider) => provider.id === id)),
        ...providers.filter((provider) => !official.has(provider.id))
      ]
      const options = []
      // "DSH default" exists only when the profile composes no engine; then DSH picks one itself.
      if (base === undefined) options.push({ value: '', label: t('webDefault') })
      for (const provider of ordered) options.push({ value: provider.id, label: titleOf(provider.id) })
      if (current !== '' && !providers.some((provider) => provider.id === current)) options.push({ value: current, label: fill(t('webMissing'), { id: current }) })
      const locked = !snapshot.writable

      const choose = async (id) => {
        if (busy || id === current) return
        setBusy(true)
        setMessage({ tone: 'muted', text: t('webSaving') })
        try {
          const ok = id === '' || id === base ? await form.unset(WEB_FIELD) : await form.set(WEB_FIELD, id)
          setMessage(ok ? { tone: 'success', text: fill(t('webSaved'), { name: id === '' ? t('webDefault') : titleOf(id) }) } : { tone: 'danger', text: t('webFailed') })
        } catch {
          setMessage({ tone: 'danger', text: t('webFailed') })
        } finally {
          setBusy(false)
        }
      }

      return h(
        'section',
        { style: styles.section, 'aria-labelledby': titleId },
        header,
        h('label', { htmlFor: selectId, style: styles.srOnly }, t('webLabel')),
        h(
          'select',
          {
            id: selectId,
            value: current,
            disabled: locked,
            'aria-describedby': locked ? `${selectId}-locked` : undefined,
            onChange: (event) => { choose(event.target.value) },
            style: { ...styles.input, maxWidth: 420, appearance: 'auto', cursor: locked ? 'default' : 'pointer' }
          },
          ...options.map((option) => h('option', { key: option.value, value: option.value }, option.label))
        ),
        locked ? h('p', { id: `${selectId}-locked`, style: styles.hint }, t('webReadOnly')) : null,
        h('div', { role: 'status', 'aria-live': 'polite' }, message === null ? null : h('p', { style: messageStyle(message.tone) }, message.text))
      )
    }

    function SearchSettingsCard(props) {
      const { t, view } = props
      if (view === 'summary') return t('summary')

      const credentials = props.credentials
      const [info, setInfo] = React.useState(null)
      const [writable, setWritable] = React.useState(true)
      const [notice, setNotice] = React.useState(null)
      const [revision, setRevision] = React.useState(0)
      const store = useBundleSettings(props.settings)

      React.useEffect(() => {
        let alive = true
        let timer
        let attempts = 0
        const started = Date.now()
        const waitOrGiveUp = () => {
          if (Date.now() - started < READY_TIMEOUT_MS) {
            timer = setTimeout(attempt, RETRY_DELAY_MS)
            return
          }
          setNotice(t('stillChecking'))
        }
        const attempt = async () => {
          if (!alive) return
          if (!credentials || typeof credentials.describe !== 'function') return waitOrGiveUp()
          attempts += 1
          try {
            const response = await credentials.describe(ALL_REFS)
            if (!alive) return
            if (!response?.ok) return waitOrGiveUp()
            const value = response.value ?? {}
            setInfo(value)
            setWritable(ALL_REFS.every((ref) => value[ref]?.writable !== false))
            setNotice(null)
          } catch {
            if (!alive) return
            if (attempts < 4) {
              timer = setTimeout(attempt, RETRY_DELAY_MS)
              return
            }
            setNotice(t('stillChecking'))
          }
        }
        attempt()
        return () => {
          alive = false
          clearTimeout(timer)
        }
      }, [credentials, revision])

      return h(
        'div',
        { style: styles.card },
        h('p', { style: styles.intro }, t('description')),
        h('ul', { style: styles.engineList }, ENGINE_LIST_KEYS.map((key) => h('li', { key, style: styles.listLine }, breakAfterDots(t(key))))),
        h(
          'section',
          { style: styles.section, 'aria-labelledby': 'dsh-search-commands-title' },
          h('div', { style: { display: 'grid', gap: 4 } },
            h('h3', { id: 'dsh-search-commands-title', style: styles.sectionTitle }, t('commandsTitle')),
            h('p', { style: styles.hint }, t('commandsHint'))),
          h('ul', { style: styles.exampleList }, COMMAND_EXAMPLES.map(([key, command]) => h(
            'li',
            { key, style: styles.listLine },
            h('code', { style: styles.code }, command),
            ' ',
            t(key)
          )))
        ),
        props.web ? h(WebSearchSection, { bridge: props.web, t }) : null,
        h(AutoOrderSection, { store, t }),
        h('h3', { style: styles.sectionTitle }, t('keysTitle')),
        info === null ? h('p', { role: 'status', style: styles.hint }, notice ?? t('checking')) : null,
        writable ? null : h('p', { style: styles.hint }, t('readOnly')),
        ...ENGINES.map((engine) => h(EngineRow, {
          key: engine.id,
          engine,
          info,
          writable,
          credentials,
          store,
          t,
          onChanged: () => setRevision((value) => value + 1)
        }))
      )
    }

    /** The search line that takes an engine (`/search <engine> <question>`, or `/search:<engine>` from the menu). */
    const COMMAND = 'search'
    const AUTO = 'auto'
    /** The short names `/search` takes for the Korean modes (ko is korea). */
    const KOREA_MODES = [
      { id: 'ko', label: 'pick.korea' },
      { id: 'ko-group', label: 'pick.koreaGroup', detail: 'pick.koreaGroupDetail' },
      { id: 'ko-seq', label: 'pick.koreaSeq', detail: 'pick.koreaSeqDetail' }
    ]

    /**
     * Engine rows of the `/search:` menu (picking the search row): the automatic engine, then the
     * engines auto uses in the user's order, then the ones left out of auto.
     * Each shows its flag, country and short quota.
     */
    async function pickerOptions(credentials, settings, t) {
      const [info, saved] = await Promise.all([
        (async () => {
          try {
            const response = await credentials?.describe?.(ALL_REFS)
            return response?.ok ? response.value ?? {} : null
          } catch {
            return null
          }
        })(),
        readSettings(settings).catch(() => null)
      ])
      const option = (engine, group) => ({
        id: engine.id,
        label: engine.name,
        detail: `${originText(engine, t, false)} · ${briefText(engine, engineState(engine, info), t)}`,
        group
      })
      const autoGroup = { name: 'auto', label: t('group.auto') }
      const auto = { id: AUTO, label: t('pick.auto'), detail: t('pick.autoDetail'), group: autoGroup, active: true }
      // The combined Korean engine sits with auto: it is not one engine of the order.
      const koreaReady = ['naver', 'kakao'].some((id) => engineState(ENGINE_BY_ID.get(id), info)?.key === 'stateKeyed')
      const koreaState = info === null || koreaReady ? null : t('pick.koreaNeedsKey')
      const korea = KOREA_MODES.map((mode) => ({
        id: mode.id,
        label: t(mode.label),
        detail: `${flagOf('KR')} ${koreaState ?? (mode.detail ? t(mode.detail) : info === null ? t('pick.koreaDetail') : t('pick.koreaReady'))}`,
        group: autoGroup
      }))
      if (saved === null) {
        const engines = { name: 'engines', label: t('group.engines') }
        return [auto, ...korea, ...ENGINES.map((engine) => option(engine, engines))]
      }
      const used = { name: 'used', label: t('group.used') }
      const unused = { name: 'unused', label: t('group.unused') }
      return [
        auto,
        ...korea,
        ...saved.order.map((id) => option(ENGINE_BY_ID.get(id), used)),
        ...ENGINES.filter((engine) => !saved.order.includes(engine.id)).map((engine) => option(engine, unused))
      ]
    }

    // ── The composer's search group ─────────────────────────────
    // `/search`, `/exa` and `/brave` are rows of their own "Search" group in
    // the `/` menu, not Host commands. A pick (or a typed line) becomes a
    // command chip; on send the Host turns the line into the message
    // (instruction in a <dsh-search> tag, then the question) and this side
    // sends it into the chat. The chat folds the tag into a "Search · engine"
    // chip. The Host also refuses the line while search is off in the chat.
    const ROUTE = 'api/dsh-search'
    /** Right after the menu's command group (1), above GPS (1.5) and the skills (2). */
    const SOURCE_ORDER = 1.4
    const SINGLE_COMMANDS = ['exa', 'brave']
    /** `/search:<engine>` is the engine-picked spelling of `/search`. */
    const ENGINE_PREFIX = `${COMMAND}:`
    /** `/search:off` and `/search:on` (typed `/search off`, `/search on`) switch the chat instead of searching. */
    const SWITCH_WORDS = ['off', 'on']
    const TOKEN = /^\/(search|exa|brave)(?::([a-z][a-z0-9-]*))?$/u
    const BLOCK = /<dsh-search command="([a-z]+)" engine="([^"\n]*)" title="([^"\n]*)"(?: count="([^"\n]*)")?>[\s\S]*?<\/dsh-search>\n?/gu
    const PLUGIN = 'dsh-search'

    // Hangul is compared letter by letter, so a syllable still being typed matches ("검ㅅ" → 검색).
    const INITIAL = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
    const MEDIAL = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ']
    const FINAL = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
    function fold(value) {
      let out = ''
      for (const ch of String(value ?? '').normalize('NFC').toLowerCase()) {
        const code = ch.codePointAt(0) - 0xac00
        out += code >= 0 && code < 11172 ? INITIAL[Math.floor(code / 588)] + MEDIAL[Math.floor((code % 588) / 28)] + FINAL[code % 28] : ch
      }
      return out
    }
    /** Whether a row's name or any word of its label starts with, or holds, the query. */
    function matches(query, ...keys) {
      const q = fold(query).trim()
      if (q === '') return true
      return keys.flatMap((key) => [key, ...String(key ?? '').split(/[\s·,()+/]+/u)]).map(fold).some((key) => key !== '' && key.includes(q))
    }

    /** `/search`, `/search:naver`, `/exa` → what the line asks for, or undefined when it is not a search line. */
    function parseToken(token) {
      const found = TOKEN.exec(String(token ?? ''))
      if (found === null) return undefined
      if (found[2] !== undefined && found[1] !== COMMAND) return undefined
      return { command: found[1], engine: found[2] }
    }

    const unescapeAttr = (value) => String(value).replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&amp;', '&')

    /** The chat rule that folds one sent <dsh-search> instruction into a chip. */
    const userTextRule = {
      id: PLUGIN,
      order: 16,
      match(text, from) {
        BLOCK.lastIndex = from
        const found = BLOCK.exec(text)
        if (found === null) return undefined
        return {
          id: PLUGIN,
          start: found.index,
          end: found.index + found[0].length,
          data: { command: found[1], engine: unescapeAttr(found[2]), title: unescapeAttr(found[3]), ...(found[4] === undefined ? {} : { count: unescapeAttr(found[4]) }) }
        }
      }
    }

    /** `Search · Naver · 30 results` */
    function chipText(data, t) {
      const count = data.count === undefined ? [] : [data.count === 'max' ? t('chip.max') : t('chip.count', { n: data.count })]
      return [t('chip.label', { title: data.title }), ...count].join(' · ')
    }

    /** The typed spelling a sent chip came from, for its tooltip. */
    function chipSource(data) {
      const engine = data.command === COMMAND ? [data.engine] : []
      return [`/${data.command}`, ...engine, ...(data.count === undefined ? [] : [data.count])].join(' ')
    }

    async function postJson(path, body) {
      const response = await fetch(`${ROUTE}/${path}`, {
        method: 'POST',
        cache: 'no-store',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body)
      })
      const value = await response.json().catch(() => null)
      if (!response.ok || value === null) throw new Error(value?.error ?? `HTTP ${response.status}`)
      return value
    }

    /**
     * Per-window cache of the Host's answer: which search lines exist (Exa and
     * Brave only with their engines registered) and, per chat, whether search is on.
     */
    const OFF = 'off'
    const stateOf = (body) => ({ mode: body.mode, title: typeof body.title === 'string' ? body.title : null, pinnable: body.pinnable !== false })
    /** The Host names the Korean modes `korea…`; the engine rows call them `ko…`. */
    const rowIdOf = (mode) => (mode === 'korea' || mode.startsWith('korea-') ? `ko${mode.slice('korea'.length)}` : mode)

    function createMenuStore() {
      let commands = null
      /** sessionId → { mode, title, pinnable } from the Host. */
      const chats = new Map()
      /** sessionId → the mode the chat had before search was turned off, for the icon to turn it back on. */
      const beforeOff = new Map()
      const inflight = new Map()
      const listeners = new Set()
      const emit = () => { for (const listener of [...listeners]) listener() }
      const load = (sessionId) => {
        if (!inflight.has(sessionId)) {
          inflight.set(sessionId, fetch(`${ROUTE}/menu?sessionId=${encodeURIComponent(sessionId)}`, { cache: 'no-store' })
            .then((response) => (response.ok ? response.json() : null))
            .then((body) => {
              if (body === null) return
              if (Array.isArray(body.commands)) commands = body.commands.filter((name) => typeof name === 'string')
              if (typeof body.mode === 'string') chats.set(sessionId, stateOf(body))
              emit()
            })
            .catch(() => {})
            .finally(() => { inflight.delete(sessionId) }))
        }
        return inflight.get(sessionId)
      }
      return {
        /** Search lines in the menu; before the Host answers, all of them. */
        commands: () => commands ?? [COMMAND, ...SINGLE_COMMANDS],
        isOn: (sessionId) => chats.get(sessionId)?.mode !== OFF,
        /** `auto` (the default), `off`, or the Host id of the engine the chat picked. */
        stateOf: (sessionId) => chats.get(sessionId) ?? { mode: AUTO, title: null, pinnable: true },
        known: (sessionId) => chats.has(sessionId),
        load,
        async ready(sessionId) {
          if (commands === null || !chats.has(sessionId)) await load(sessionId)
        },
        setOn(sessionId, value) {
          chats.set(sessionId, { ...(chats.get(sessionId) ?? { title: null, pinnable: true }), mode: value ? AUTO : OFF })
          emit()
        },
        /** The Host's answer to a switch. */
        setState(sessionId, body) {
          const previous = chats.get(sessionId)?.mode ?? AUTO
          const next = stateOf(body)
          if (next.mode === OFF && previous !== OFF) beforeOff.set(sessionId, previous)
          chats.set(sessionId, next)
          emit()
        },
        /** What the icon turns an off chat back to: its engine before off, else auto. */
        modeBeforeOff: (sessionId) => beforeOff.get(sessionId) ?? AUTO,
        /** After the Host restarted, every chat is back on auto. */
        reset() {
          chats.clear()
          beforeOff.clear()
          commands = null
          emit()
        },
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        }
      }
    }

    /**
     * The `/` menu's Search group.
     * @param {{ t: Function, menu: ReturnType<typeof createMenuStore>, options: () => Promise<any[]>, send: (sessionId: string, text: string) => Promise<void> }} deps
     */
    function createSearchSource({ t, menu, options, send, stateNotice, announce }) {
      const rowOf = (command) => (command === COMMAND
        ? { name: COMMAND, label: t('menu.search'), description: t('menu.searchDetail'), hint: t('menu.searchHint'), icon: MenuSearchIcon, drill: true }
        : { name: command, label: command === 'exa' ? 'Exa' : 'Brave', description: t('menu.single', { title: command === 'exa' ? 'Exa' : 'Brave' }), hint: t('menu.singleHint'), icon: command === 'exa' ? MenuExaIcon : MenuBraveIcon })
      /** The row after the search line: turn this chat's search off, or back on while it is off. */
      const switchRow = (session) => (menu.isOn(session.sessionId)
        ? { name: `${ENGINE_PREFIX}off`, label: t('menu.turnOff'), description: t('menu.turnOffDetail'), hint: t('menu.switchHint'), icon: MenuSearchOffIcon }
        : { name: `${ENGINE_PREFIX}on`, label: t('menu.turnOn'), description: t('menu.turnOnDetail'), hint: t('menu.switchHint'), icon: MenuSearchIcon })
      const rowsOf = (session) => menu.commands().flatMap((command) => (command === COMMAND ? [rowOf(command), switchRow(session)] : [rowOf(command)]))

      const claimFor = (session, command, engine) => ({
        name: command,
        token: `/${engine === undefined ? command : `${command}:${engine}`} `,
        hint: t(SWITCH_WORDS.includes(engine) ? 'menu.switchHint' : engine === undefined && command === COMMAND ? 'menu.searchHint' : 'menu.singleHint'),
        async submit(args, _actx, attachments) {
          if (Array.isArray(attachments) && attachments.length > 0) return { kind: 'error', text: t('menu.attachments') }
          if (SWITCH_WORDS.includes(engine) && String(args ?? '').trim() !== '') return { kind: 'error', text: t('menu.switchNoQuestion') }
          let prepared
          try {
            prepared = await postJson('prepare', {
              sessionId: session.sessionId,
              command,
              args: engine === undefined ? String(args ?? '') : `${engine} ${String(args ?? '')}`
            })
          } catch {
            return { kind: 'error', text: t('menu.failed') }
          }
          // `/search on`, `/search off` and a bare `/search`: the Host switched or read the chat; nothing to send.
          if (prepared.ok === true && prepared.state !== null && typeof prepared.state === 'object' && typeof prepared.state.mode === 'string') {
            menu.setState(session.sessionId, prepared.state)
            if (typeof prepared.text !== 'string') return { kind: 'success' }
            // A switch shows itself on the search chip, so it leaves no notice above the composer;
            // a screen reader still hears the new state. Asking for the state is what the notice is for.
            const word = engine ?? String(args ?? '').trim().toLowerCase()
            if (SWITCH_WORDS.includes(word)) {
              announce?.(prepared.text)
              return { kind: 'success' }
            }
            stateNotice?.shown(session.sessionId, prepared.text)
            return { kind: 'success', text: prepared.text }
          }
          if (prepared.off === true) menu.setOn(session.sessionId, false)
          if (prepared.ok !== true) return { kind: 'error', text: typeof prepared.text === 'string' ? prepared.text : t('menu.failed') }
          try {
            await send(session.sessionId, prepared.prompt)
          } catch (error) {
            return { kind: 'error', text: t('menu.sendFailed', { message: error instanceof Error ? error.message : String(error) }) }
          }
          return { kind: 'success' }
        }
      })

      /** A line this group answers: one of its tokens, and Exa or Brave only while registered. */
      const claimOfToken = (session, token) => {
        const parsed = parseToken(token)
        if (parsed === undefined || !menu.commands().includes(parsed.command)) return undefined
        return claimFor(session, parsed.command, parsed.engine)
      }

      return {
        trigger: '/',
        name: t('menu.group'),
        order: SOURCE_ORDER,
        async candidates(session, { query, position, signal }) {
          if (position !== 'leading') return []
          const text = String(query ?? '')
          if (text.toLowerCase().startsWith(ENGINE_PREFIX)) {
            const rest = text.slice(ENGINE_PREFIX.length)
            const list = await options()
            if (signal?.aborted) return []
            return list
              .filter((option) => matches(rest, option.id, option.label))
              .map((option) => ({ name: `${ENGINE_PREFIX}${option.id}`, label: option.label, description: option.detail, section: option.group?.label, hint: t('menu.singleHint') }))
          }
          await menu.ready(session.sessionId)
          if (signal?.aborted) return []
          return rowsOf(session).filter((row) => matches(text, row.name, row.label, t('menu.group')))
        },
        warm(session) {
          void menu.load(session.sessionId)
        },
        onPick({ candidate, action, session }) {
          // Picking the search row (click, Enter or Tab) opens the engine list in
          // place, as the bare `/search` picker did before; an engine row then
          // becomes the chip. Typing `/search ` with a space still claims at once.
          if (candidate.name === COMMAND) return { text: `/${ENGINE_PREFIX}`, continue: true }
          const parsed = parseToken(`/${candidate.name}`)
          return parsed === undefined ? undefined : { claim: claimFor(session, parsed.command, parsed.engine) }
        },
        matchSpace(session, token) {
          const claim = claimOfToken(session, token)
          return claim === undefined ? undefined : { claim }
        },
        async matchEnter(session, line, signal, envelope) {
          const trimmed = String(line ?? '').trim()
          const space = trimmed.search(/\s/u)
          const token = space === -1 ? trimmed : trimmed.slice(0, space)
          if (parseToken(token) === undefined) return undefined
          await menu.ready(session.sessionId)
          if (signal?.aborted) return undefined
          const claim = claimOfToken(session, token)
          if (claim === undefined) return undefined
          if ((envelope?.attachments ?? 0) > 0) throw new Error(t('menu.attachments'))
          return { claim }
        },
        async matchClaim(session, token, signal) {
          await menu.ready(session.sessionId)
          if (signal?.aborted) return undefined
          return claimOfToken(session, token)
        }
      }
    }

    // ── Sent chip and the composer's search button ──────────────
    function SearchGlyph({ off }) {
      return h('svg', { viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: `${PLUGIN}-glyph` },
        h('circle', { cx: 11, cy: 11, r: 7 }),
        h('path', { d: 'm20 20-3.5-3.5', className: `${PLUGIN}-handle` }),
        off ? h('path', { d: 'M3 3l18 18', className: `${PLUGIN}-slash` }) : null)
    }

    /** The `/` menu rows' magnifier, drawn on the menu's own 16-unit grid at its regular 1-unit stroke. */
    function MenuSearchIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1 },
        h('circle', { cx: 6.59, cy: 6.49, r: 5.37 }),
        h('path', { d: 'M10.3 10.39l4.48 4.48' }))
    }

    /** The switch row's slashed magnifier (Lucide search-slash on the same grid): the slash stays inside the lens, so the ink is the magnifier's. */
    function MenuSearchOffIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1 },
        h('circle', { cx: 6.59, cy: 6.49, r: 5.37 }),
        h('path', { d: 'M10.3 10.39l4.48 4.48' }),
        h('path', { d: 'M8.27 4.81 4.91 8.17' }))
    }

    // The `/exa` and `/brave` rows carry the marks kept in icons/exa.svg and icons/brave.svg, placed on the
    // menu's 16-unit grid and drawn in the text colour like the menu's other icons, so they follow the theme:
    // visible size 0.97 of the magnifier's (the kit's rule for filled logos) and the visible centre on the
    // grid's centre, measured with measure-icon-optics.
    /** Exa logomark (exa.ai/brand). */
    function MenuExaIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false' },
        h('path', { fill: 'currentColor', fillRule: 'evenodd', transform: 'translate(2.6302 0.95) scale(0.0775)', d: 'M150.5 14.1064C150.5 14.3356 150.421 14.5579 150.277 14.736L88.4766 91L150.277 167.264C150.421 167.442 150.5 167.664 150.5 167.894V181C150.5 181.552 150.052 182 149.5 182H1C0.44772 182 0 181.552 0 181V0.999995C0 0.44771 0.447715 0 1 0H149.5C150.052 0 150.5 0.447715 150.5 1V14.1064ZM30.4059 162.719H121.728L76.0664 106.326L30.4059 162.719ZM19.2949 100.261V145.787L56.1572 100.261H19.2949ZM19.2949 80.9801H55.5434L19.2949 36.2121V80.9801ZM76.0664 75.6731L121.728 19.281H30.4059L76.0664 75.6731Z' }))
    }

    /** Brave mark (SuperTinyIcons, cropped to the shield): the shield with the lion left open. */
    function MenuBraveIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false' },
        h('path', { fill: 'currentColor', fillRule: 'evenodd', transform: 'translate(-1.3689 -1.2481) scale(0.0365)', d: 'M416 158l9-23c-24-25-33-43-72-34l-35-40H194l-35 40c-38-3-45 6-72 34l10 23-12 34 39 150c8 32 14 45 37 61l72 49c7 4 16 12 23 12 8 0 16-8 23-12l72-49c23-16 29-29 37-61l40-150zM308 343c8-7-13-16-22-20-10-5-20-8-30-11-10 2-20 6-30 11-9 5-30 11-22 20 15 11 34 27 52 39l52-39m35-216-43 7c-5 0-17-5-27-8s-17-3-17-3-7 0-17 3-22 8-27 8l-43-7s-45 54-45 66c0 16 32 42 45 57 17 13-7 31 3 51 7 12 18 20 25 19 17-5 48-21 55-41-2-15-38-20-45-35 0-15 18-27 17-44-2-15-45-22-59-29-2-2-1-3 6-3 21-3 47-4 66 8 8 19-16 63-3 71 19 3 26 5 45 0 13-3-8-55-4-71 14-11 49-10 66-8 8 0 8 1 6 3-15 5-51 15-59 29-1 13 17 31 17 44-2 14-42 18-44 36 2 19 40 32 55 40 7 1 18-7 24-19 9-16-14-35 3-51 15-15 42-36 45-57 0-12-45-66-45-66' }))
    }

    function createSearchReference(t) {
      return function SearchReference({ node }) {
        return h('span', { className: `${PLUGIN}-chip`, title: chipSource(node.data), 'data-dsh-search': node.data.command },
          h(SearchGlyph, { off: false }), h('span', { className: `${PLUGIN}-chip-label` }, chipText(node.data, t)))
      }
    }

    function Check() {
      return h('svg', { viewBox: '0 0 24 24', width: 14, height: 14, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M5 12.5l4.5 4.5L19 7.5' }))
    }
    function Chevron() {
      return h('svg', { viewBox: '0 0 24 24', width: 12, height: 12, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'm6 9 6 6 6-6' }))
    }

    /** Rows of the engine menu: the engine rows of `/search:` grouped as there, then "Search off". */
    function menuSections(list, t) {
      const sections = []
      for (const option of list ?? []) {
        const label = option.group?.label ?? ''
        if (sections.at(-1)?.label !== label) sections.push({ label, items: [] })
        sections.at(-1).items.push({ id: option.id, label: option.label, detail: option.detail })
      }
      sections.push({ label: '', items: [{ id: OFF, label: t('toggle.offItem'), detail: t('toggle.offDetail'), off: true }] })
      return sections
    }

    /**
     * The open menu shows the auto group and the first few engines; the rest
     * scrolls. A taller list made the user scroll past every engine to reach "off".
     */
    const MENU_MAX_HEIGHT = 420

    /** Place the open menu above the button (below when there is no room), inside the window by 8px. */
    function placeMenu(button, pop) {
      const margin = 8
      const rect = button.getBoundingClientRect()
      const width = Math.min(pop.offsetWidth, window.innerWidth - margin * 2)
      const left = Math.min(Math.max(rect.left, margin), window.innerWidth - width - margin)
      const above = rect.top - 6 - margin
      const below = window.innerHeight - rect.bottom - 6 - margin
      pop.style.left = `${left}px`
      const tall = Math.min(pop.scrollHeight, MENU_MAX_HEIGHT)
      if (above >= tall || above >= below) {
        pop.style.top = 'auto'
        pop.style.bottom = `${window.innerHeight - rect.top + 6}px`
        pop.style.maxHeight = `${Math.max(Math.min(above, MENU_MAX_HEIGHT), 120)}px`
      } else {
        pop.style.bottom = 'auto'
        pop.style.top = `${rect.bottom + 6}px`
        pop.style.maxHeight = `${Math.max(Math.min(below, MENU_MAX_HEIGHT), 120)}px`
      }
    }

    /**
     * The composer's search button: which engine this chat's web searches use
     * (auto unless picked), or search off. The menu is a popover in the top
     * layer, so the docked composer does not clip it.
     */
    /**
     * The composer notice the `/search` state line leaves stays until another
     * notice replaces it (DSH never clears it), so a later switch with the
     * button would leave it saying the old state. The button replaces it with
     * the new state line, but only while that notice is still the one this
     * group left: a newer notice (a /plan result, say) is not ours to cover.
     * @param {(sessionId: string) => any} inputOf - the session's composer facade (conversation.input.for)
     */
    function createStateNotice(inputOf) {
      /** sessionId → the state line last left in that chat's composer. */
      const left = new Map()
      const showing = (input) => {
        const store = input?.notices
        const value = typeof store?.getSnapshot === 'function' ? store.getSnapshot() : typeof store?.get === 'function' ? store.get() : undefined
        return value === undefined ? undefined : typeof value?.text === 'string' ? value.text : null
      }
      return {
        shown(sessionId, text) {
          if (typeof text === 'string') left.set(sessionId, text)
        },
        refresh(sessionId, text) {
          const last = left.get(sessionId)
          if (last === undefined || typeof text !== 'string') return
          let input
          try {
            input = inputOf(sessionId)
          } catch {
            input = undefined
          }
          if (typeof input?.notify !== 'function') return
          // A composer that cannot be read is trusted to still show ours.
          const now = showing(input)
          if (now !== undefined && now !== last) {
            left.delete(sessionId)
            return
          }
          input.notify('info', text)
          left.set(sessionId, text)
        }
      }
    }

    /**
     * A polite live region outside the composer, for news that needs no visible line.
     * @param {Document} doc
     */
    function createAnnouncer(doc) {
      let region = null
      return {
        say(text) {
          if (region === null) return
          // Emptied first, so the same words twice are read twice.
          region.textContent = ''
          setTimeout(() => { if (region !== null) region.textContent = text }, 50)
        },
        mount() {
          region = doc.createElement('div')
          region.setAttribute('aria-live', 'polite')
          region.setAttribute('role', 'status')
          region.className = `${PLUGIN}-announce`
          doc.body.appendChild(region)
          return () => { region?.remove(); region = null }
        }
      }
    }

    const NOTICE = '[role="status"][class$="_notice"]'
    const CLOSE_ICON = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M4 4l8 8M12 4l-8 8"/></svg>'

    /**
     * An X on the composer notice. DSH keeps a notice until the next one replaces it; the X clears it
     * through the composer's own notice store, as a new empty notice would, and hands the keyboard back.
     * @param {{ t: Function, inputOf: (sessionId: string) => any, doc: Document }} deps
     */
    function createNoticeClose({ t, inputOf, doc }) {
      const close = (notice) => {
        const sessionId = notice.closest('[data-conversation-session]')?.getAttribute('data-conversation-session')
        let input
        try {
          input = typeof sessionId === 'string' && sessionId !== '' ? inputOf(sessionId) : undefined
        } catch {
          input = undefined
        }
        if (typeof input?.notices?.set !== 'function') {
          notice.hidden = true
          return
        }
        input.notices.set(null)
        input.focus?.()
      }
      return {
        attach(notice) {
          if (notice.querySelector('[data-dsh-notice-close]') !== null) return
          const button = doc.createElement('button')
          button.setAttribute('type', 'button')
          button.setAttribute('data-dsh-notice-close', '')
          button.setAttribute('aria-label', t('notice.close'))
          button.innerHTML = CLOSE_ICON
          button.addEventListener('click', () => close(notice))
          notice.appendChild(button)
        }
      }
    }

    function createSearchToggle({ t, menu, options, stateNotice }) {
      return function SearchToggle({ sessionId }) {
        const [, setRevision] = React.useState(0)
        const [busy, setBusy] = React.useState(false)
        const [failed, setFailed] = React.useState(false)
        const [open, setOpen] = React.useState(false)
        const [list, setList] = React.useState(null)
        const buttonRef = React.useRef(null)
        const groupRef = React.useRef(null)
        // 켜짐·꺼짐이 처음 그린 뒤 바뀐 적이 있을 때만 움직인다(대화를 열 때마다 튀지 않게). 엔진만 바꿀 때는 움직이지 않는다.
        const firstOff = React.useRef(null)
        const moved = React.useRef(false)
        const popRef = React.useRef(null)
        const refresh = () => options().then(setList, () => setList((value) => value ?? []))
        React.useEffect(() => menu.subscribe(() => setRevision((value) => value + 1)), [])
        React.useEffect(() => {
          if (typeof sessionId === 'string' && !menu.known(sessionId)) void menu.load(sessionId)
        }, [sessionId])
        React.useEffect(() => { void refresh() }, [])
        React.useEffect(() => {
          const pop = popRef.current
          if (pop === null) return undefined
          const onToggle = (event) => {
            const isOpen = event.newState === 'open'
            setOpen(isOpen)
            if (!isOpen) return
            void refresh()
            placeMenu(groupRef.current ?? buttonRef.current, pop)
            const checked = pop.querySelector('[aria-checked="true"]') ?? pop.querySelector('[role="menuitemradio"]')
            checked?.focus()
          }
          pop.addEventListener('toggle', onToggle)
          return () => pop.removeEventListener('toggle', onToggle)
        }, [typeof sessionId === 'string'])
        React.useEffect(() => {
          // Rows arrive after the menu opened: place it again and focus the current one.
          const pop = popRef.current
          if (!open || pop === null) return
          placeMenu(groupRef.current ?? buttonRef.current, pop)
          if (!pop.contains(document.activeElement)) (pop.querySelector('[aria-checked="true"]') ?? pop.querySelector('[role="menuitemradio"]'))?.focus()
        }, [open, list])
        if (typeof sessionId !== 'string') return null

        const { mode, title, pinnable } = menu.stateOf(sessionId)
        const current = mode === AUTO || mode === OFF ? mode : rowIdOf(mode)
        const picked = list?.find((option) => option.id === current)
        const label = mode === OFF ? t('toggle.off') : mode === AUTO ? t('toggle.on') : t('toggle.label', { engine: picked?.label ?? title ?? mode })
        const menuId = `${PLUGIN}-menu-${String(sessionId).replace(/[^\w-]/gu, '_')}`

        const close = () => {
          try { popRef.current?.hidePopover?.() } catch { /* already closed */ }
          buttonRef.current?.focus()
        }
        const save = async (id) => {
          setBusy(true)
          setFailed(false)
          try {
            const body = await postJson('switch', { sessionId, mode: id })
            menu.setState(sessionId, body)
            stateNotice?.refresh(sessionId, body.text)
          } catch {
            setFailed(true)
          } finally {
            setBusy(false)
          }
        }
        const choose = (id) => {
          close()
          if (id === current || busy) return
          void save(id)
        }
        /** The icon and the label, one button like the plan chip: search off, or back on to the engine the chat had before. */
        const flip = () => {
          if (busy) return
          void save(mode === OFF ? rowIdOf(menu.modeBeforeOff(sessionId)) : OFF)
        }
        const onKeyDown = (event) => {
          const items = [...popRef.current.querySelectorAll('[role="menuitemradio"]')]
          const at = items.indexOf(document.activeElement)
          const move = (index) => { event.preventDefault(); items[(index + items.length) % items.length]?.focus() }
          if (event.key === 'ArrowDown') move(at + 1)
          else if (event.key === 'ArrowUp') move(at - 1)
          else if (event.key === 'Home') move(0)
          else if (event.key === 'End') move(items.length - 1)
          else if (event.key === 'Escape') { event.preventDefault(); close() }
          else if (event.key === 'Tab') close()
        }
        const item = (row) => h('button', {
          key: row.id,
          type: 'button',
          role: 'menuitemradio',
          'aria-checked': row.id === current ? 'true' : 'false',
          tabIndex: -1,
          className: `${PLUGIN}-item`,
          'data-off': row.off ? 'true' : undefined,
          onClick: () => { choose(row.id) }
        },
        h('span', { className: `${PLUGIN}-item-check` }, row.id === current ? h(Check) : null),
        h('span', { className: `${PLUGIN}-item-label` }, row.label),
        row.detail ? h('span', { className: `${PLUGIN}-item-detail` }, row.detail) : null)

        const state = mode === OFF ? 'off' : mode === AUTO ? 'on' : 'engine'
        if (firstOff.current === null) firstOff.current = mode === OFF
        else if (firstOff.current !== (mode === OFF)) moved.current = true
        const flipLabel = mode === OFF ? t('toggle.turnOn') : t('toggle.turnOff')
        return h('span', { className: `${PLUGIN}-toggle-wrap` },
          h('span', { ref: groupRef, className: `${PLUGIN}-toggle`, 'data-state': state, 'data-motion': moved.current ? '' : undefined, 'aria-busy': busy ? 'true' : undefined },
          h('button', {
            type: 'button',
            className: `${PLUGIN}-toggle-flip`,
            // 명령 단축키 플러그인의 검색 키(⌘⇧S)가 이 버튼을 누른다.
            'data-action': 'search-toggle',
            'aria-label': flipLabel,
            title: flipLabel,
            onClick: flip
          },
          h('span', { className: `${PLUGIN}-toggle-icon` }, h(SearchGlyph, { off: mode === OFF })),
          h('span', { className: `${PLUGIN}-toggle-label` }, label)),
          h('button', {
            ref: buttonRef,
            type: 'button',
            className: `${PLUGIN}-toggle-open`,
            'aria-haspopup': 'menu',
            'aria-expanded': open ? 'true' : 'false',
            'aria-controls': menuId,
            'aria-label': t('toggle.title'),
            title: t('toggle.title'),
            // Not disabled while saving: a disabled button would drop the focus the menu just gave back.
            'aria-busy': busy ? 'true' : undefined,
            popovertarget: menuId
          },
          h('span', { className: `${PLUGIN}-toggle-chevron` }, h(Chevron)))),
          h('div', { ref: popRef, id: menuId, popover: 'auto', role: 'menu', 'aria-label': t('toggle.menu'), className: `${PLUGIN}-menu`, onKeyDown },
            !pinnable && mode !== AUTO && mode !== OFF ? h('p', { className: `${PLUGIN}-menu-note` }, t('toggle.notPinnable')) : null,
            list === null ? h('p', { className: `${PLUGIN}-menu-note`, role: 'status' }, t('toggle.loading')) : null,
            menuSections(list ?? [], t).map((section, index) => h('div', { key: `${index}-${section.label}`, role: 'group', 'aria-label': section.label || undefined, className: `${PLUGIN}-menu-group` },
              section.label ? h('div', { className: `${PLUGIN}-menu-title`, 'aria-hidden': 'true' }, section.label) : h('div', { className: `${PLUGIN}-menu-separator`, role: 'separator' }),
              section.items.map(item)))),
          failed ? h('span', { className: `${PLUGIN}-toggle-error`, role: 'status' }, t('toggle.failed')) : null)
      }
    }

    // Geometry follows the command-keys plan chip beside it (28px tall, 7px sides,
    // 13px/500, 14px glyph), and on looks and moves like it: tinted fill and a
    // pop when turned on; off is plain. The label stays "검색" either way; the
    // slashed glyph and the fill tell them apart, so it has no dot like the plan
    // chip's (whose glyph does not change).
    // Text on that fill mixes the accent with the label colour: the accent
    // alone reads about 4:1 there, under the 4.5:1 WCAG asks of small text.
    // The composer notice (where a bare /search answers) has the card's width and max-width
    // but no border-box, so its side padding put it 8px past each side of the card.
    // The X sits at the end of the notice's first line; its 44px target reaches past the bar.
    const CSS = `
[role="status"][class$="_notice"]{box-sizing:border-box;display:flex;align-items:flex-start;gap:8px;padding-right:4px;word-break:keep-all;overflow-wrap:break-word}
[data-dsh-notice-close]{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin:0 0 0 auto;padding:0;border:none;border-radius:4px;background:transparent;color:inherit;cursor:pointer}
[data-dsh-notice-close]::before{content:'';position:absolute;inset:-13px}
[data-dsh-notice-close] svg{display:block}
@media (hover:hover){[data-dsh-notice-close]:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06));color:var(--dsw-alias-label-primary,#1f1f1f)}}
[data-dsh-notice-close]:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))}
.${PLUGIN}-announce{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
.${PLUGIN}-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:0 6px;margin:0 2px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));color:color-mix(in srgb,var(--dsw-alias-state-business-primary,#3d7be0) 75%,var(--dsw-alias-label-primary,#1f1f1f));font-size:inherit;line-height:inherit;vertical-align:baseline;white-space:nowrap}
.${PLUGIN}-chip .${PLUGIN}-glyph{flex:none;display:block}
.${PLUGIN}-chip-label{overflow:hidden;text-overflow:ellipsis}
.${PLUGIN}-toggle-wrap{display:inline-flex;align-items:center;gap:6px;min-width:0}
/* One pill like the plan chip beside it, the arrow inside it next to the label as on the access-mode
   trigger: the icon and the label are one on/off button, the arrow alone opens the engine menu. The
   whole pill fills and pops together. */
.${PLUGIN}-toggle{position:relative;display:inline-flex;align-items:center;gap:2px;min-width:0;max-width:240px;height:28px;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary,#374151);font-size:13px;line-height:20px;font-weight:500;transition:background-color .18s ease,color .18s ease}
.${PLUGIN}-toggle-flip,.${PLUGIN}-toggle-open{display:inline-flex;align-items:center;height:28px;margin:0;border:none;outline:none;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:inherit;font:inherit;cursor:pointer}
.${PLUGIN}-toggle-flip{position:relative;flex:0 1 auto;min-width:0;gap:4px;padding:0 0 0 7px}
/* A 44px tall target, as the plan chip's; it looks 28px. */
.${PLUGIN}-toggle-flip::before{content:'';position:absolute;inset:-8px 0}
/* 24px wide for the pointer, the arrow at its left so it sits by the label. */
.${PLUGIN}-toggle-open{flex:none;justify-content:center;width:24px;padding:0}
.${PLUGIN}-toggle:not([data-state="off"]){background:var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12));color:color-mix(in srgb,var(--dsw-alias-state-business-primary,#3d7be0) 75%,var(--dsw-alias-label-primary,#1f1f1f))}
.${PLUGIN}-toggle[data-motion]:not([data-state="off"]){animation:${PLUGIN}-pop .26s ease-out}
.${PLUGIN}-toggle[data-motion]:not([data-state="off"]) .${PLUGIN}-handle{stroke-dasharray:5;animation:${PLUGIN}-draw-handle .3s ease-out .06s both}
.${PLUGIN}-toggle[data-motion][data-state="off"] .${PLUGIN}-slash{stroke-dasharray:26;animation:${PLUGIN}-draw-slash .3s ease-out both}
@keyframes ${PLUGIN}-pop{0%{transform:scale(.94)}55%{transform:scale(1.05)}100%{transform:scale(1)}}
@keyframes ${PLUGIN}-draw-handle{from{stroke-dashoffset:5}to{stroke-dashoffset:0}}
@keyframes ${PLUGIN}-draw-slash{from{stroke-dashoffset:26}to{stroke-dashoffset:0}}
@media (prefers-reduced-motion:reduce){.${PLUGIN}-toggle,.${PLUGIN}-toggle *{animation:none!important;transition:none!important}}
@media (hover:hover){.${PLUGIN}-toggle-flip:hover,.${PLUGIN}-toggle-open:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}.${PLUGIN}-toggle:not([data-state="off"]) .${PLUGIN}-toggle-flip:hover,.${PLUGIN}-toggle:not([data-state="off"]) .${PLUGIN}-toggle-open:hover{background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary,rgba(61,123,224,.12)),var(--dsw-alias-state-business-primary,#3d7be0) 6%)}}
.${PLUGIN}-toggle-flip:focus-visible,.${PLUGIN}-toggle-open:focus-visible{z-index:1;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))}
.${PLUGIN}-toggle-open:focus-visible{position:relative}
.${PLUGIN}-toggle[aria-busy="true"]{opacity:.6}
.${PLUGIN}-toggle[aria-busy="true"] button{cursor:progress}
.${PLUGIN}-toggle-icon{display:inline-flex;flex:0 0 auto;width:14px;height:14px}
.${PLUGIN}-toggle-icon .${PLUGIN}-glyph{display:block}
.${PLUGIN}-toggle-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.${PLUGIN}-toggle-chevron{display:inline-flex;flex:0 0 auto;color:var(--dsw-alias-label-caption,#6b7280);transition:transform 120ms ease}
.${PLUGIN}-toggle:not([data-state="off"]) .${PLUGIN}-toggle-chevron{color:inherit}
.${PLUGIN}-toggle-open[aria-expanded="true"] .${PLUGIN}-toggle-chevron{transform:rotate(180deg)}
.${PLUGIN}-menu{position:fixed;inset:auto;margin:0;box-sizing:border-box;width:max-content;min-width:300px;max-width:calc(100vw - 16px);padding:4px;overflow-y:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l1,rgba(0,0,0,.12));border-radius:var(--dsw-radius-md,10px);background:var(--dsw-specific-menu,var(--dsw-alias-card-fill,#fff));color:var(--dsw-alias-label-primary,#1f1f1f);box-shadow:0 8px 24px rgba(0,0,0,.16);font-size:13px;line-height:20px;scrollbar-width:thin;scrollbar-color:var(--dsw-alias-label-caption,#9ca3af) transparent}
.${PLUGIN}-menu-group+.${PLUGIN}-menu-group{margin-top:2px}
.${PLUGIN}-menu-title{padding:6px 8px 2px;font-size:12px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-secondary,#4b5563);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.${PLUGIN}-menu-separator{height:.5px;margin:4px 8px;background:var(--dsw-alias-border-l1,rgba(0,0,0,.12))}
.${PLUGIN}-menu-note{contain:inline-size;margin:0;padding:6px 8px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#4b5563);word-break:keep-all;overflow-wrap:anywhere}
.${PLUGIN}-item{display:grid;grid-template-columns:14px minmax(0,1fr);column-gap:8px;align-items:center;width:100%;box-sizing:border-box;padding:6px 8px;border:none;border-radius:var(--dsw-radius-sm,6px);outline:none;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.${PLUGIN}-item:hover,.${PLUGIN}-item:focus-visible{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
.${PLUGIN}-item:focus-visible{box-shadow:inset 0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,#3d7be0))}
.${PLUGIN}-item-check{grid-row:1;grid-column:1;display:inline-flex;width:14px;height:14px;color:var(--dsw-alias-state-business-primary,#3d7be0)}
.${PLUGIN}-item-label{grid-row:1;grid-column:2;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.${PLUGIN}-item-detail{grid-row:2;grid-column:2;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary,#4b5563);white-space:nowrap}
/* A window too narrow for the widest line lets the details wrap between words instead of cutting them. */
@media (max-width:480px){.${PLUGIN}-item-detail{white-space:normal;word-break:keep-all;overflow-wrap:anywhere}}
.${PLUGIN}-toggle-error{color:var(--dsw-alias-state-error-primary,#b91c1c);font-size:12px;line-height:18px;white-space:nowrap}
@container (max-width:460px){.${PLUGIN}-toggle-wrap,.${PLUGIN}-toggle{flex:none}.${PLUGIN}-toggle-flip{flex:none;justify-content:center;width:24px;padding:0}.${PLUGIN}-toggle-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}}
`

    function apply(ctx) {
      const t = ctx.locale.bind(NS)
      // The web search section joins only when the Host has the shared settings
      // forms and the web provider list; older Hosts show the rest of the card.
      const web = createWebBridge()
      if (typeof ctx.inject === 'function') ctx.inject(['configForms', 'remote.web'], (scope) => {
        scope.effect(() => {
          web.set({
            form: scope.configForms.get(WEB_NS),
            // DSH's Web search page dictionary, for the names it gives its own providers.
            pageText: ctx.locale.bind(WEB_PAGE_NS),
            listProviders: () => scope.remote.web.listProviders(),
            onProvidersChanged: (listener) => {
              const offs = [ctx.remote.$on?.('web/providers-changed', listener), ctx.on?.('connection/reset', listener)]
              return () => { for (const off of offs) if (typeof off === 'function') off() }
            }
          })
          return () => web.set(null)
        }, 'search: web search setting')
      })
      ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'dsh-search-settings: dictionaries')
      // The bundle's own detail page renders this keyed config section.
      ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
        name: 'plugins.bundle.config',
        key: '@dsh-korean/search',
        locale: NS,
        inject: () => ({ credentials: ctx.remote.credentials, settings: ctx.remote.settings, web })
      }, SearchSettingsCard))

      // The composer: the `/` menu's Search group, the sent chip and the search button.
      const menu = createMenuStore()
      const send = async (sessionId, text) => {
        const session = ctx.sessions.binding(sessionId)?.session
        if (session === undefined) throw new Error('no session')
        const result = await session.prompt([{ type: 'text', text }], 'queue')
        if (result?.ok === false) throw new Error(result.error?.message ?? 'refused')
      }
      const inputOf = (sessionId) => {
        const actx = ctx.sessions.scope?.(sessionId)
        return actx?.get?.('conversation')?.input?.for?.(actx)
      }
      const stateNotice = createStateNotice(inputOf)
      const announcer = createAnnouncer(document)
      ctx.effect(() => announcer.mount(), 'search: screen reader line')
      const source = createSearchSource({ t, menu, options: () => pickerOptions(ctx.remote.credentials, ctx.remote.settings, t), send, stateNotice, announce: (text) => announcer.say(text) })
      const closer = createNoticeClose({ t, inputOf, doc: document })
      ctx.effect(() => {
        const attachAll = () => { for (const notice of document.querySelectorAll(NOTICE)) closer.attach(notice) }
        attachAll()
        const watcher = new MutationObserver(attachAll)
        watcher.observe(document.body, { childList: true, subtree: true })
        return () => {
          watcher.disconnect()
          for (const button of document.querySelectorAll('[data-dsh-notice-close]')) button.remove()
        }
      }, 'search: notice close button')
      ctx.effect(() => {
        const tag = document.createElement('style')
        tag.dataset.plugin = PLUGIN
        tag.textContent = CSS
        document.head.appendChild(tag)
        return () => tag.remove()
      }, 'search: composer styles')
      ctx.effect(() => {
        const off = ctx.on?.('connection/reset', () => menu.reset())
        return () => { if (typeof off === 'function') off() }
      }, 'search: host restart')
      ctx.effect(() => ctx.inputTriggers.registerSource(source), 'search: / source')
      ctx.effect(() => ctx.uiConversation.userText.register(userTextRule), 'search: user text')
      ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
        name: 'conversation.user.text.node', key: PLUGIN, priority: 100
      }, createSearchReference(t)))
      // 모델 선택 바로 앞(아래 줄 오른쪽). 왼쪽 줄은 계획·목표 칩이 아이콘을 보일 자리로 둔다.
      ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
        name: 'conversation.input.right', id: PLUGIN, order: 10, label: () => t('toggle.on')
      }, createSearchToggle({ t, menu, options: () => pickerOptions(ctx.remote.credentials, ctx.remote.settings, t), stateNotice })))
    }
    // For the tests: the pure parts of the composer's search group.
    apply.testing = { parseToken, matches, userTextRule, chipText, chipSource, createMenuStore, createSearchSource, createStateNotice, createNoticeClose, createAnnouncer, pickerOptions, menuSections, rowIdOf }

    return { inject: ['slots', 'locale', 'remote', 'remote.credentials', 'remote.settings', 'sessions', 'inputTriggers', 'uiConversation'], apply }
  }
})
