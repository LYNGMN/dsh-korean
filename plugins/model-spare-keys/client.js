/**
 * Browser half of the model-key failover bundle.
 *
 * It adds a panel inside every provider card of Settings → Models whose
 * provider authenticates with a named key; the Host half says which do. Each row shows which key slot is active, lets the user save spare
 * keys into the credential store, and can move to the next key or go back to
 * the first one. Key values are never rendered back.
 *
 * It also gives the one Host command `/model-keys` its `/` menu face: a key
 * icon and a translated title on its row, and a popup of its sub-commands per
 * provider when the row is picked (or `/model-keys` is sent bare). A picked
 * line runs as the Host command, so its result shows in the chat as before; in
 * a blank new Session, where DSH draws no command rows, it shows as a notice.
 */
window.__ModuleLoader__.load({
  id: '@dsh-korean/model-spare-keys',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'modelKeyFailover'
    const RETRY_DELAY_MS = 1500
    const READY_TIMEOUT_MS = 8000

    const en = {
      title: 'Model spare keys',
      description: 'Add spare API keys for this provider. When the key in use is rejected or runs out, the next key takes over and the request is sent again.',
      cardHint: 'The API key field above is key 1, the main key. It stays as you typed it even when a spare takes over. A rate-limited key rests for a moment and is used again; a rejected key rests for several hours.',
      filled: 'saved',
      commandHint: 'To switch by hand, pick /model-keys in a chat, or type /model-keys next {route} or /model-keys sync {route}.',
      'menu.label': 'Model keys',
      'menu.words': 'spare keys,api keys,keys',
      'popup.placeholder': 'Find an action or provider',
      'popup.empty': 'No model provider with a named key was found.',
      'popup.noResults': 'No matching action.',
      'popup.all': 'All providers',
      'popup.statusAll': 'Status of every provider',
      'popup.logAll': 'Switch log',
      'popup.status': 'Status',
      'popup.next': 'Move to the next key',
      'popup.sync': 'Back to the first key',
      'popup.log': 'Switch log',
      'popup.describe': 'Key slots as JSON',
      key: 'Key {n}',
      save: 'Save keys',
      saving: 'Saving…',
      saved: 'Spare keys saved.',
      active: 'key {n} in use',
      none: 'No spare key yet.',
      configured: '{count} spare key(s) saved',
      readOnly: 'The credential store is read-only here.',
      failed: 'The keys could not be saved.',
      statusFailed: 'The key state could not be read yet.',
      checking: 'Checking the current keys…',
    }

    const ko = {
      title: '모델 예비 키',
      description: '이 공급자에 예비 API 키를 등록해요. 쓰던 키가 거절되거나 한도가 다 차면 다음 키로 바꿔서 같은 요청을 다시 보내요.',
      cardHint: '위의 API 키 칸이 1번 키(메인)예요. 예비 키로 넘어가도 이 칸은 바뀌지 않아요. 요청 제한에 걸린 키는 잠시 쉬었다가 다시 쓰고, 거절된 키는 몇 시간 쉬어요.',
      filled: '저장됨',
      commandHint: '직접 바꾸려면 대화창에서 /model-keys를 고르거나 /model-keys next {route}, /model-keys sync {route}를 입력해 주세요.',
      'menu.label': '모델 키',
      'menu.words': '예비 키,api 키,키,열쇠',
      'popup.placeholder': '동작이나 공급자 찾기',
      'popup.empty': '이름 붙은 키를 쓰는 모델 공급자를 찾지 못했어요.',
      'popup.noResults': '맞는 동작이 없어요.',
      'popup.all': '모든 공급자',
      'popup.statusAll': '모든 공급자 상태 보기',
      'popup.logAll': '전환 기록 보기',
      'popup.status': '지금 상태',
      'popup.next': '다음 키로 바꾸기',
      'popup.sync': '처음 키로 되돌리기',
      'popup.log': '전환 기록',
      'popup.describe': '키 칸 보기(JSON)',
      key: '{n}번 키',
      save: '키 저장',
      saving: '저장하는 중…',
      saved: '예비 키를 저장했어요.',
      active: '{n}번 키 사용 중',
      none: '아직 예비 키가 없어요.',
      configured: '예비 키 {count}개 저장됨',
      readOnly: '이 자격 증명 저장소는 읽기 전용이라 여기서 저장할 수 없어요.',
      failed: '키를 저장하지 못했어요.',
      statusFailed: '아직 키 상태를 읽지 못했어요.',
      checking: '키 상태를 확인하는 중이에요…',
    }

    const zh = {
      title: '模型备用密钥',
      description: '为此提供商添加备用 API 密钥。当正在使用的密钥被拒绝或额度耗尽时，自动切换至下一个密钥并重新发送请求。',
      cardHint: '上方的 API 密钥栏为第 1 个密钥（主密钥）。即使切换至备用密钥，该栏内容也不会改变。遇到限流的密钥会短暂冷却后恢复使用，被拒绝的密钥则会停用数小时。',
      filled: '已保存',
      commandHint: '如需手动切换，可在对话中选择 /model-keys，或输入 /model-keys next {route}、/model-keys sync {route}。',
      'menu.label': '模型密钥',
      'menu.words': '备用密钥,api 密钥,密钥',
      'popup.placeholder': '查找操作或提供商',
      'popup.empty': '未找到使用命名密钥的模型提供商。',
      'popup.noResults': '没有匹配的操作。',
      'popup.all': '所有提供商',
      'popup.statusAll': '所有提供商状态',
      'popup.logAll': '切换日志',
      'popup.status': '状态',
      'popup.next': '切换至下一个密钥',
      'popup.sync': '切回第一个密钥',
      'popup.log': '切换日志',
      'popup.describe': '以 JSON 查看密钥槽位',
      key: '密钥 {n}',
      save: '保存密钥',
      saving: '正在保存…',
      saved: '已保存备用密钥。',
      active: '正在使用第 {n} 个密钥',
      none: '尚无备用密钥。',
      configured: '已保存 {count} 个备用密钥',
      readOnly: '此处凭据存储为只读状态。',
      failed: '无法保存密钥。',
      statusFailed: '暂无法读取密钥状态。',
      checking: '正在检查当前密钥…',
    }
    const ja = {
      title: 'モデル予備キー',
      description: 'このプロバイダーの予備 API キーを登録します。使用中のキーが拒否されたり上限に達すると、次のキーに切り替えて同じリクエストを再送します。',
      cardHint: '上の API キー欄が 1 番目（メイン）のキーです。予備キーに切り替わってもこの欄は変わりません。レート制限のキーは少し休ませて再利用し、拒否されたキーは数時間休ませます。',
      filled: '保存済み',
      commandHint: '手動で切り替えるには会話で /model-keys を選ぶか、/model-keys next {route}、/model-keys sync {route} を入力してください。',
      'menu.label': 'モデルキー',
      'menu.words': '予備キー,apiキー,キー',
      'popup.placeholder': '操作またはプロバイダーを検索',
      'popup.empty': '名前付きキーを使うモデルプロバイダーが見つかりません。',
      'popup.noResults': '一致する操作がありません。',
      'popup.all': 'すべてのプロバイダー',
      'popup.statusAll': '全プロバイダーの状態',
      'popup.logAll': '切り替え履歴',
      'popup.status': '状態',
      'popup.next': '次のキーへ切り替え',
      'popup.sync': '最初のキーに戻す',
      'popup.log': '切り替え履歴',
      'popup.describe': 'キースロットを JSON で表示',
      key: 'キー {n}',
      save: 'キーを保存',
      saving: '保存中…',
      saved: '予備キーを保存しました。',
      active: 'キー {n} を使用中',
      none: '予備キーはまだありません。',
      configured: '予備キー {count} 件を保存済み',
      readOnly: 'ここでは資格情報ストアが読み取り専用です。',
      failed: 'キーを保存できませんでした。',
      statusFailed: 'まだキー状態を読み取れません。',
      checking: '現在のキーを確認中…',
    }
    const es = {
      title: 'Claves de respaldo del modelo',
      description: 'Añade claves API de respaldo para este proveedor. Si la clave actual falla o se agota, pasa a la siguiente y reintenta.',
      cardHint: 'El campo de arriba es la clave 1 (principal). Permanece intacto al usar un respaldo. Las claves limitadas descansan un momento; las rechazadas, varias horas.',
      filled: 'guardada',
      commandHint: 'Para cambiar manualmente, elige /model-keys en el chat o escribe /model-keys next {route} o /model-keys sync {route}.',
      'menu.label': 'Claves de modelo',
      'menu.words': 'claves de respaldo,claves api,claves',
      'popup.placeholder': 'Buscar acción o proveedor',
      'popup.empty': 'No se encontró ningún proveedor con clave nombrada.',
      'popup.noResults': 'Sin acciones coincidentes.',
      'popup.all': 'Todos los proveedores',
      'popup.statusAll': 'Estado de todos los proveedores',
      'popup.logAll': 'Registro de cambios',
      'popup.status': 'Estado',
      'popup.next': 'Pasar a la siguiente clave',
      'popup.sync': 'Volver a la primera clave',
      'popup.log': 'Registro de cambios',
      'popup.describe': 'Ranuras de clave en JSON',
      key: 'Clave {n}',
      save: 'Guardar claves',
      saving: 'Guardando…',
      saved: 'Claves de respaldo guardadas.',
      active: 'clave {n} en uso',
      none: 'Aún no hay claves de respaldo.',
      configured: '{count} clave(s) de respaldo guardada(s)',
      readOnly: 'El almacén de credenciales es de solo lectura aquí.',
      failed: 'No se pudieron guardar las claves.',
      statusFailed: 'No se pudo leer el estado de las claves.',
      checking: 'Comprobando las claves actuales…',
    }
    const fr = {
      title: 'Clés de secours du modèle',
      description: 'Ajoutez des clés API de secours pour ce fournisseur. Si la clé active est refusée ou épuisée, la suivante prend le relais.',
      cardHint: 'Le champ ci-dessus est la clé 1 (principale). Il reste inchangé lors d’une bascule. Une clé limitée repose un instant ; une clé refusée, plusieurs heures.',
      filled: 'enregistrée',
      commandHint: 'Pour basculer manuellement, choisissez /model-keys dans la discussion ou saisissez /model-keys next {route}.',
      'menu.label': 'Clés de modèle',
      'menu.words': 'clés de secours,clés api,clés',
      'popup.placeholder': 'Rechercher une action ou un fournisseur',
      'popup.empty': 'Aucun fournisseur avec clé nommée trouvé.',
      'popup.noResults': 'Aucune action correspondante.',
      'popup.all': 'Tous les fournisseurs',
      'popup.statusAll': 'État de tous les fournisseurs',
      'popup.logAll': 'Journal des bascules',
      'popup.status': 'État',
      'popup.next': 'Passer à la clé suivante',
      'popup.sync': 'Revenir à la première clé',
      'popup.log': 'Journal des bascules',
      'popup.describe': 'Emplacements en JSON',
      key: 'Clé {n}',
      save: 'Enregistrer les clés',
      saving: 'Enregistrement…',
      saved: 'Clés de secours enregistrées.',
      active: 'clé {n} active',
      none: 'Aucune clé de secours.',
      configured: '{count} clé(s) de secours enregistrée(s)',
      readOnly: 'Le coffre d’identifiants est en lecture seule ici.',
      failed: 'Impossible d’enregistrer les clés.',
      statusFailed: 'État des clés indisponible pour le moment.',
      checking: 'Vérification des clés actuelles…',
    }
    const de = {
      title: 'Modell-Ersatzschlüssel',
      description: 'Hinterlege Ersatz-API-Schlüssel für diesen Anbieter. Wird der aktive Schlüssel abgelehnt oder erschöpft, übernimmt der nächste.',
      cardHint: 'Das API-Schlüssel-Feld oben ist Schlüssel 1 (Hauptschlüssel) und bleibt unverändert. Begrenzte Schlüssel pausieren kurz, abgelehnte mehrere Stunden.',
      filled: 'gespeichert',
      commandHint: 'Zum manuellen Wechseln /model-keys im Chat wählen oder /model-keys next {route} eingeben.',
      'menu.label': 'Modellschlüssel',
      'menu.words': 'ersatzschlüssel,api-schlüssel,schlüssel',
      'popup.placeholder': 'Aktion oder Anbieter suchen',
      'popup.empty': 'Kein Anbieter mit benanntem Schlüssel gefunden.',
      'popup.noResults': 'Keine passende Aktion.',
      'popup.all': 'Alle Anbieter',
      'popup.statusAll': 'Status aller Anbieter',
      'popup.logAll': 'Wechselprotokoll',
      'popup.status': 'Status',
      'popup.next': 'Zum nächsten Schlüssel wechseln',
      'popup.sync': 'Zurück zum ersten Schlüssel',
      'popup.log': 'Wechselprotokoll',
      'popup.describe': 'Schlüssel-Slots als JSON',
      key: 'Schlüssel {n}',
      save: 'Schlüssel speichern',
      saving: 'Speichern…',
      saved: 'Ersatzschlüssel gespeichert.',
      active: 'Schlüssel {n} aktiv',
      none: 'Noch kein Ersatzschlüssel.',
      configured: '{count} Ersatzschlüssel gespeichert',
      readOnly: 'Der Zugangsdatenspeicher ist hier schreibgeschützt.',
      failed: 'Schlüssel konnten nicht gespeichert werden.',
      statusFailed: 'Schlüsselstatus noch nicht verfügbar.',
      checking: 'Aktuelle Schlüssel werden geprüft…',
    }
    const ru = {
      title: 'Резервные ключи модели',
      description: 'Добавьте запасные API-ключи для этого провайдера. При отказе или исчерпании лимита текущего ключа запрос повторится со следующим.',
      cardHint: 'Поле выше — ключ 1 (основной), он не меняется при переключении. Ключи с лимитом отдыхают недолго, отклонённые — несколько часов.',
      filled: 'сохранён',
      commandHint: 'Для ручного переключения выберите /model-keys или введите /model-keys next {route}.',
      'menu.label': 'Ключи моделей',
      'menu.words': 'резервные ключи,api ключи,ключи',
      'popup.placeholder': 'Найти действие или провайдера',
      'popup.empty': 'Провайдер с именованным ключом не найден.',
      'popup.noResults': 'Подходящих действий нет.',
      'popup.all': 'Все провайдеры',
      'popup.statusAll': 'Статус всех провайдеров',
      'popup.logAll': 'Журнал переключений',
      'popup.status': 'Статус',
      'popup.next': 'Переключить на следующий ключ',
      'popup.sync': 'Вернуться к первому ключу',
      'popup.log': 'Журнал переключений',
      'popup.describe': 'Слоты ключей в JSON',
      key: 'Ключ {n}',
      save: 'Сохранить ключи',
      saving: 'Сохранение…',
      saved: 'Резервные ключи сохранены.',
      active: 'ключ {n} активен',
      none: 'Резервных ключей пока нет.',
      configured: 'Сохранено резервных ключей: {count}',
      readOnly: 'Хранилище учётных данных здесь доступно только для чтения.',
      failed: 'Не удалось сохранить ключи.',
      statusFailed: 'Пока не удалось прочитать состояние ключей.',
      checking: 'Проверка текущих ключей…',
    }
    const pt = {
      title: 'Chaves reserva do modelo',
      description: 'Adicione chaves de API reserva para este provedor. Se a chave em uso for recusada ou esgotar, a próxima assume e reenvia a solicitação.',
      cardHint: 'O campo acima é a chave 1 (principal) e não muda na troca. Chaves limitadas descansam por instantes; recusadas, por várias horas.',
      filled: 'salva',
      commandHint: 'Para trocar manualmente, escolha /model-keys no chat ou digite /model-keys next {route}.',
      'menu.label': 'Chaves de modelo',
      'menu.words': 'chaves reserva,chaves api,chaves',
      'popup.placeholder': 'Buscar ação ou provedor',
      'popup.empty': 'Nenhum provedor com chave nomeada encontrado.',
      'popup.noResults': 'Nenhuma ação correspondente.',
      'popup.all': 'Todos os provedores',
      'popup.statusAll': 'Status de todos os provedores',
      'popup.logAll': 'Histórico de trocas',
      'popup.status': 'Status',
      'popup.next': 'Ir para a próxima chave',
      'popup.sync': 'Voltar à primeira chave',
      'popup.log': 'Histórico de trocas',
      'popup.describe': 'Slots de chave em JSON',
      key: 'Chave {n}',
      save: 'Salvar chaves',
      saving: 'Salvando…',
      saved: 'Chaves reserva salvas.',
      active: 'chave {n} em uso',
      none: 'Sem chaves reserva ainda.',
      configured: '{count} chave(s) reserva salva(s)',
      readOnly: 'O cofre de credenciais é somente leitura aqui.',
      failed: 'Não foi possível salvar as chaves.',
      statusFailed: 'Ainda não foi possível ler o estado das chaves.',
      checking: 'Verificando as chaves atuais…',
    }
    const DICTIONARIES = { en, zh, ko, ja, es, fr, de, ru, pt }

    const styles = {
      section: { display: 'grid', gap: 12, marginTop: 24, paddingTop: 20, borderTop: '1px solid var(--dsw-alias-border-secondary, #e5e7eb)' },
      title: { margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--dsw-alias-label-primary, #111827)' },
      hint: { margin: 0, fontSize: 12, lineHeight: 1.5, wordBreak: 'keep-all', overflowWrap: 'anywhere', textWrap: 'pretty', color: 'var(--dsw-alias-label-tertiary, #6b7280)' },
      row: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
      card: { display: 'grid', gap: 8, padding: 12, border: '1px solid var(--dsw-alias-border-secondary, #e5e7eb)', borderRadius: 10 },
      label: { fontSize: 13, fontWeight: 500, color: 'var(--dsw-alias-label-primary, #111827)' },
      input: {
        width: '100%',
        boxSizing: 'border-box',
        minHeight: 36,
        padding: '7px 10px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-secondary, #d1d5db)',
        background: 'var(--dsw-alias-bg-base, #fff)',
        color: 'var(--dsw-alias-label-primary, #111827)',
        fontSize: 12,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
      },
      button: {
        minHeight: 36,
        padding: '7px 12px',
        borderRadius: 8,
        border: '1px solid var(--dsw-alias-border-secondary, #d1d5db)',
        background: 'var(--dsw-alias-bg-base, #fff)',
        color: 'var(--dsw-alias-label-primary, #111827)',
        fontSize: 12,
        cursor: 'pointer'
      },
      primary: {
        minHeight: 36,
        padding: '7px 12px',
        borderRadius: 8,
        border: 'none',
        background: 'var(--dsw-alias-brand-primary, #2563eb)',
        color: '#fff',
        fontSize: 12,
        cursor: 'pointer'
      }
    }

    function toneStyle(tone) {
      if (tone === 'success') return { ...styles.hint, color: 'var(--dsw-alias-label-success, #15803d)' }
      if (tone === 'danger') return { ...styles.hint, color: 'var(--dsw-alias-label-danger, #b91c1c)' }
      return styles.hint
    }

    /** Spare keys per provider; the Host half uses the same default. */
    const SPARE_SLOTS = 4

    /** The credential reference a provider's profile names, read from the settings the page already shows. */
    function keyRefOf(view, entry) {
      const namespaces = Array.isArray(view?.namespaces) ? view.namespaces : []
      let node = namespaces.find((namespace) => namespace.ns === entry.settingsNs)?.value
      for (const segment of entry.settingsPath ?? []) node = node === null || typeof node !== 'object' ? undefined : node[segment]
      const ref = node?.apiKeyEnv
      if (typeof ref === 'string' && /^[A-Za-z_][A-Za-z0-9_]*$/.test(ref)) return ref
      // The official DeepSeek route is a single connection whose schema default
      // is DEEPSEEK_API_KEY; a view that omits the default still names it.
      if (entry?.provider === 'deepseek-official') return 'DEEPSEEK_API_KEY'
      return undefined
    }

    /** The reference that records the key actually in use; keep in step with failover-core.js. */
    function activeRefOf(keyRef) {
      return keyRef.endsWith('_API_KEY')
        ? `${keyRef.slice(0, -'_API_KEY'.length)}_ACTIVE_KEY`
        : `${keyRef}_ACTIVE`
    }

    function ProviderRow(props) {
      const { t, entry, settings, credentials } = props
      const [info, setInfo] = React.useState(null)
      const [missing, setMissing] = React.useState(false)
      const [drafts, setDrafts] = React.useState({})
      const [saving, setSaving] = React.useState(false)
      const [status, setStatus] = React.useState(null)
      const frame = (body) => h(
        'section',
        { style: styles.section, 'aria-label': t('title') },
        h('h4', { style: styles.title }, t('title')),
        h('p', { style: styles.hint }, t('description')),
        h('p', { style: styles.hint }, t('cardHint')),
        body
      )

      // Slot names follow from the provider's own key reference, so a provider
      // added later shows up here without any change to this plugin.
      const readState = React.useCallback(async () => {
        if (!settings || typeof settings.describe !== 'function' || !credentials || typeof credentials.describe !== 'function') return 'retry'
        try {
          const described = await settings.describe()
          if (!described?.ok) return 'retry'
          const keyRef = keyRefOf(described.value, entry)
          if (keyRef === undefined) return 'none'
          const activeRef = activeRefOf(keyRef)
          const names = Array.from({ length: SPARE_SLOTS + 1 }, (_, index) => `${keyRef}_${index + 1}`)
          const response = await credentials.describe([keyRef, ...names, activeRef])
          if (!response?.ok) return 'retry'
          const main = response.value?.[keyRef]
          const activeInfo = response.value?.[activeRef]
          const slots = names.map((name, index) => ({
            slot: index + 1,
            name,
            configured: response.value?.[name]?.configured === true,
            masked: response.value?.[name]?.masked
          }))
          // Key values never reach the page; the masked previews are enough to
          // tell which slot holds the key in use. The active reference is the
          // source of truth; the main reference is the fallback for a state
          // written before this layout existed.
          const findSlot = (masked) => typeof masked === 'string'
            ? slots.find((slot) => slot.configured && slot.masked === masked)
            : undefined
          const active = findSlot(activeInfo?.masked) ?? findSlot(main?.masked)
          setInfo({ keyRef, activeRef, slots, active: active?.slot ?? null })
          return 'ok'
        } catch {
          return 'retry'
        }
      }, [settings, credentials, entry])

      React.useEffect(() => {
        let alive = true
        const started = Date.now()
        const tick = async () => {
          if (!alive) return
          const outcome = await readState()
          if (!alive || outcome === 'ok') return
          if (outcome === 'retry' && Date.now() - started < READY_TIMEOUT_MS) setTimeout(tick, RETRY_DELAY_MS)
          else setMissing(outcome === 'none' ? 'none' : 'failed')
        }
        tick()
        return () => {
          alive = false
        }
      }, [readState])

      // A provider without a named key (account sign-in, native auth) has no
      // spare-key slots, so its card shows nothing extra.
      if (info === null) {
        if (missing === 'none') return null
        return frame(h('p', { role: 'status', style: styles.hint }, missing === 'failed' ? t('statusFailed') : t('checking')))
      }

      const spare = info.slots.slice(1)

      const save = async () => {
        if (typeof credentials.set !== 'function') {
          setStatus({ tone: 'danger', text: t('readOnly') })
          return
        }
        const entries = spare.map((slot) => [slot.name, String(drafts[slot.name] ?? '').trim()]).filter(([, value]) => value.length > 0)
        if (entries.length === 0) return
        setSaving(true)
        setStatus(null)
        try {
          for (const [ref, value] of entries) {
            if (!/^[\x21-\x7E]+$/.test(value)) throw new Error(t('failed'))
            const response = await credentials.set(ref, value)
            if (response && response.ok === false) throw new Error(response.error?.message ?? response.message ?? t('failed'))
          }
          setDrafts({})
          setStatus({ tone: 'success', text: t('saved') })
          await readState()
        } catch (error) {
          // The host's own message is not translated: lead with the translated one, keep the detail after it.
          const detail = typeof error?.message === 'string' ? error.message.trim() : ''
          setStatus({ tone: 'danger', text: detail && detail !== t('failed') ? `${t('failed')} (${detail})` : t('failed') })
        } finally {
          setSaving(false)
        }
      }

      const spareCount = spare.filter((slot) => slot.configured).length
      const summary = [
        spareCount === 0 ? t('none') : t('configured').replace('{count}', () => String(spareCount)),
        spareCount === 0 || info.active === null ? null : t('active').replace('{n}', () => String(info.active))
      ].filter(Boolean).join(' · ')
      return frame(h(
        'div',
        { style: styles.card },
        h('p', { style: styles.hint }, summary),
        spare.map((slot) =>
          h('input', {
            key: slot.name,
            type: 'password',
            autoComplete: 'new-password',
            'aria-label': t('key').replace('{n}', () => String(slot.slot)),
            // Match the main API key field: a saved key shows the server's
            // masked preview (first and last characters) as the placeholder.
            placeholder: slot.configured && slot.masked
              ? `${t('key').replace('{n}', () => String(slot.slot))} · ${slot.masked}`
              : `${t('key').replace('{n}', () => String(slot.slot))}${slot.configured ? ` · ${t('filled')}` : ''}`,
            value: drafts[slot.name] ?? '',
            disabled: saving,
            onChange: (event) => setDrafts({ ...drafts, [slot.name]: event.target.value }),
            style: styles.input
          })
        ),
        h(
          'div',
          { style: styles.row },
          h('button', { type: 'button', onClick: save, disabled: saving, style: styles.primary }, saving ? t('saving') : t('save'))
        ),
        h('p', { style: styles.hint }, t('commandHint').split('{route}').join(entry.provider)),
        status === null ? null : h('p', { role: status.tone === 'danger' ? 'alert' : 'status', style: toneStyle(status.tone) }, status.text)
      ))
    }

    /**
     * Render the spare-key editor inside a provider card. The Models page
     * dispatches this keyed slot for every llm-pi-ai card; a card that is not
     * configured yet, or whose provider has no named key, renders nothing.
     */
    function ModelKeyFailoverPanel(props) {
      const { t } = props
      const entry = props.provider
      if (typeof entry?.provider !== 'string' || entry.provider === '' || props.configured === false) return null
      return h(ProviderRow, { key: entry.provider, t, entry, settings: props.settings, credentials: props.credentials })
    }


    // ── `/model-keys` in the `/` menu ─────────────────────────────
    const COMMAND = 'model-keys'
    const PROVIDERS_ROUTE = 'api/dsh-model-key-failover/providers'
    /** Per-provider sub-commands in popup order; `status` and `log` also run for every provider. */
    const PROVIDER_ACTIONS = ['status', 'next', 'sync', 'log', 'describe']

    /**
     * Lucide `key` (ISC) on the menu's 16-unit grid with a 1-unit stroke, like DSH's own row icons.
     * Scaled to 0.74 and centred so its visible size matches the search row's magnifier (measured 0.96).
     */
    function KeyIcon({ size = 16, className }) {
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, className, 'aria-hidden': true, focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.351, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('g', { transform: 'translate(8 8) scale(0.74) translate(-11.85 -11.75)' },
          h('path', { d: 'm15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4' }),
          h('path', { d: 'm21 2-9.6 9.6' }),
          h('circle', { cx: 7.5, cy: 15.5, r: 5.5 })))
    }

    /** The popup rows: two for every provider, then each provider's own group. */
    function popupOptions(providers, t) {
      const all = { name: '*', label: t('popup.all') }
      const rows = [
        { id: 'status', label: t('popup.statusAll'), detail: `/${COMMAND} status`, group: all },
        { id: 'log', label: t('popup.logAll'), detail: `/${COMMAND} log`, group: all },
      ]
      for (const provider of providers) {
        const group = { name: provider.route, label: provider.name === provider.route ? provider.route : `${provider.name} · ${provider.route}` }
        for (const action of PROVIDER_ACTIONS) {
          rows.push({ id: `${action} ${provider.route}`, label: t(`popup.${action}`), detail: `/${COMMAND} ${action} ${provider.route}`, group })
        }
      }
      return rows
    }

    async function fetchProviders(signal) {
      const response = await fetch(PROVIDERS_ROUTE, { cache: 'no-store', signal })
      const body = response.ok ? await response.json().catch(() => null) : null
      return Array.isArray(body?.providers)
        ? body.providers.filter((provider) => typeof provider?.route === 'string' && provider.route !== '')
          .map((provider) => ({ route: provider.route, name: typeof provider.name === 'string' && provider.name !== '' ? provider.name : provider.route }))
        : []
    }

    /** The bare-invocation popup of the Host command; a pick runs `/model-keys <id>` as that command. */
    function createDecoration({ t, providers = fetchProviders, execute }) {
      return {
        name: COMMAND,
        available: () => true,
        ui: {
          kind: 'popupSelect',
          searchLabels: () => ({ placeholder: t('popup.placeholder'), empty: t('popup.empty'), noResults: t('popup.noResults') }),
          async options(_session, signal) {
            return popupOptions(await providers(signal), t)
          },
          async onSelect(option, session) {
            const result = await execute(session.sessionId, `/${COMMAND} ${option.id}`)
            if (result?.ok === false) console.warn(`[model-key-failover] /${COMMAND} ${option.id}:`, result.error?.message ?? 'refused')
          },
        },
      }
    }

    // ── `/` 메뉴 줄 모양과 새 세션의 결과 ─────────────────────────
    // DSH는 기본 명령 줄에만 아이콘과 번역 이름을 준다. Host 명령 줄은 `/` 메뉴의 `command` 공급원
    // 후보를 감싸 붙인다. 메시지를 보내기 전인 새 세션에는 DSH가 명령 기록 줄을 그리지 않으므로,
    // 그때만 결과를 입력창 알림으로 보인다. 알림 칸은 줄바꿈을 무시하므로 줄마다 끊어 보이게 한다.
    // 키트 플러그인마다 같은 코드를 둔다(플러그인끼리 코드를 나눠 쓰지 않는다).
    const CORDIS_ORIGINAL = Symbol.for('cordis.original')
    const NOTICE_LINES_CSS = '[role="status"][class$="_notice"]{white-space:pre-line}'

    /** Whether a typed menu query names the row by one of its non-ASCII words ("모델", "승인"). */
    function namesRow(query, words) {
      const fold = (value) => String(value ?? '').normalize('NFC').toLowerCase().replace(/\s+/gu, '')
      const q = fold(query)
      if (q === '' || !/[^\x00-\x7f]/u.test(q)) return false
      return words.map(fold).some((word) => word !== '' && word.includes(q))
    }

    /**
     * Give one Host command row of the `/` command source its icon and title.
     * The wrapper stays in place if another plugin wrapped the source after it,
     * but stops changing rows once disposed.
     * @param {{ command: string, label: () => string, words: () => string[], icon: Function }} face
     */
    function wrapCommandRow(service, face) {
      const target = service?.[CORDIS_ORIGINAL] ?? service
      if (target === null || typeof target !== 'object') return () => {}
      let active = true
      const wrapped = new Map()
      const dress = (row) => (row?.name === face.command ? { ...row, label: face.label(), icon: face.icon } : row)
      const patch = (source) => {
        if (source?.trigger !== '/' || source.name !== 'command' || typeof source.candidates !== 'function') return
        if (wrapped.has(source) || Object.isFrozen(source)) return
        const original = source.candidates
        const wrapper = async (session, request) => {
          const rows = await original.call(source, session, request)
          if (!active || !Array.isArray(rows)) return rows
          if (rows.some((row) => row?.name === face.command) || request?.position !== 'leading' || !namesRow(request?.query, [face.label(), ...face.words()])) return rows.map(dress)
          // A translated title is not in the source's own name search: add the row from the full list.
          const all = await original.call(source, session, { ...request, query: '' })
          const row = Array.isArray(all) ? all.find((candidate) => candidate?.name === face.command) : undefined
          return row === undefined ? rows.map(dress) : [...rows.map(dress), dress(row)]
        }
        wrapped.set(source, { original, wrapper })
        source.candidates = wrapper
      }
      for (const source of target.live?.sources ?? []) patch(source)
      const register = target.registerSource
      const own = Object.prototype.hasOwnProperty.call(target, 'registerSource')
      let registerWrapper
      if (typeof register === 'function') {
        registerWrapper = function (source, ...rest) {
          if (active) patch(source)
          return register.call(this, source, ...rest)
        }
        target.registerSource = registerWrapper
      }
      return () => {
        active = false
        if (registerWrapper !== undefined && target.registerSource === registerWrapper) {
          if (own) target.registerSource = register
          else delete target.registerSource
        }
        for (const [source, { original, wrapper }] of wrapped) if (source.candidates === wrapper) source.candidates = original
        wrapped.clear()
      }
    }

    /** Show a command result as the composer notice, only in a Session that has no turn yet. */
    function showInBlankSession(sessions, sessionId, result) {
      if (typeof result?.text !== 'string' || result.text === '') return false
      try {
        if (sessions?.binding?.(sessionId)?.session?.getSnapshot?.()?.blank !== true) return false
        const actx = sessions.scope?.(sessionId)
        const input = actx?.get?.('conversation')?.input?.for?.(actx)
        if (typeof input?.notify !== 'function') return false
        input.notify(result.kind === 'error' ? 'error' : 'info', result.text)
        return true
      } catch {
        return false
      }
    }

    /** Row face, blank-Session results and multi-line notices for one Host command. */
    function installCommandFace(ctx, face) {
      if (typeof ctx.inject !== 'function') return
      ctx.inject(['inputTriggers'], (scope) => {
        scope.effect(() => wrapCommandRow(scope.inputTriggers, face), `${face.command}: / menu row`)
      })
      ctx.inject(['sessions'], (scope) => {
        // A line sent through DSH's own command path reports here once the Host ran it.
        scope.effect(() => scope.on('command/executed', (sessionId, name, result) => {
          if (name === face.command) showInBlankSession(scope.sessions, sessionId, result)
        }), `${face.command}: result in a blank session`)
      })
      ctx.effect(() => {
        if (typeof document === 'undefined') return () => {}
        const tag = document.createElement('style')
        tag.dataset.dshNoticeLines = face.command
        tag.textContent = NOTICE_LINES_CSS
        document.head.appendChild(tag)
        return () => tag.remove()
      }, `${face.command}: notice lines`)
    }

    function applyMenu(ctx) {
      if (typeof ctx.inject !== 'function') return
      const t = ctx.locale.bind(NS)
      installCommandFace(ctx, { command: COMMAND, label: () => t('menu.label'), words: () => t('menu.words').split(','), icon: KeyIcon })
      ctx.inject(['commandUi', 'remote', 'remote.commands', 'sessions'], (scope) => {
        const execute = async (sessionId, line) => {
          const result = await scope.remote.commands.execute(sessionId, line, [])
          // The popup runs the line itself, so DSH's `command/executed` does not fire for it.
          if (result?.ok === true && result.value !== undefined) showInBlankSession(scope.sessions, sessionId, result.value.result)
          return result
        }
        scope.effect(() => scope.commandUi.decorate(createDecoration({ t, execute })), 'model-key-failover: /model-keys popup')
      })
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'model-key-failover: dictionaries')
      // Bound once here, where both Remote namespaces are declared in this
      // plugin's own `inject`: a namespace read from inside a render is not
      // guaranteed to be reachable.
      const credentials = ctx.remote.credentials
      const settings = ctx.remote.settings
      const face = {
        credentials: {
          describe: (refs) => credentials.describe(refs),
          set: (ref, value) => credentials.set(ref, value)
        },
        settings: { describe: () => settings.describe() }
      }
      // The slot key is the owning settings namespace: pi-ai covers custom
      // providers, llm-deepseek is the official DeepSeek single connection.
      for (const key of ['llm-pi-ai', 'llm-deepseek']) {
        ctx.slots.inject('settings.models.provider-card', () => ctx.slots.register({
          name: 'settings.models.provider-card',
          key,
          locale: NS,
          inject: () => face
        }, ModelKeyFailoverPanel))
      }
      applyMenu(ctx)
    }
    // For the tests: the menu parts.
    apply.testing = { createDecoration, popupOptions, wrapCommandRow, showInBlankSession, namesRow, KeyIcon, dictionaries: DICTIONARIES }

    return { inject: ['slots', 'locale', 'remote', 'remote.credentials', 'remote.settings'], apply }
  }
})
