/**
 * `gpsm_setup` — AI가 부르는 GPSM 설치 도구.
 *
 * GPSM 안내가 "설치 안 됨"이나 "GPSM 이름 없음" 스킬을 보이면, AI가 이 도구로 상태를 보고 설치를 제안한다.
 * - `status`: 읽기만 한다. 승인 없이 돈다.
 * - `install`: 원본을 받고 ~/.dsh/skills에 감싸개를 쓴다. 권한 설정과 상관없이 늘 사람의 승인을 받는다
 *   (`tools/pre-execute`에서 `ask`로 바꿈). 거절된 호출은 그대로 거절한다. 이 플러그인은 승인을 대신하지 않는다.
 *
 * 도구 설명·인자는 모델이 읽으므로 영어로 둔다. 결과 글과 승인 창 글은 사람이 읽으므로 DSH 언어를 따른다.
 */

export const TOOL_NAME = 'gpsm_setup'

/** 승인 창에 보일 까닭. */
export const INSTALL_ASK = Object.freeze({
  kind: 'ask',
  reason: 'GPSM setup downloads skill packs from GitHub and writes skill files under ~/.dsh/skills. It always needs the user to approve.',
  displayReason: {
    en: 'GPSM setup wants to install skill packs: it downloads missing packs from GitHub and adds /<pack>-<name> skills under ~/.dsh/skills. Existing files stay as they are.',
    ko: 'GPSM 스킬 묶음을 설치하려고 해요: 빠진 묶음을 GitHub에서 받고 ~/.dsh/skills에 /<묶음>-<이름> 스킬을 더해요. 이미 있는 파일은 그대로 둬요.',
    zh: 'GPSM 想要安装技能包：从 GitHub 下载缺少的包，并在 ~/.dsh/skills 中添加 /<包>-<名称> 技能。已有文件保持不变。',
    ja: 'GPSM がスキルパックをインストールしようとしています：足りないパックを GitHub からダウンロードし、~/.dsh/skills に /<パック>-<名前> スキルを追加します。既存のファイルはそのままです。',
    es: 'GPSM quiere instalar paquetes de habilidades: descarga de GitHub los que faltan y añade habilidades /<paquete>-<nombre> en ~/.dsh/skills. Los archivos existentes no se tocan.',
    fr: 'GPSM veut installer des packs de skills : il télécharge ceux qui manquent depuis GitHub et ajoute des skills /<pack>-<nom> dans ~/.dsh/skills. Les fichiers existants restent inchangés.',
    de: 'GPSM möchte Skill-Pakete installieren: Fehlende Pakete werden von GitHub geladen und /<Paket>-<Name>-Skills unter ~/.dsh/skills hinzugefügt. Vorhandene Dateien bleiben unverändert.',
    ru: 'GPSM хочет установить пакеты навыков: загрузит недостающие пакеты с GitHub и добавит навыки /<пакет>-<имя> в ~/.dsh/skills. Существующие файлы не меняются.',
    pt: 'O GPSM quer instalar pacotes de skills: baixa do GitHub os que faltam e adiciona skills /<pacote>-<nome> em ~/.dsh/skills. Os arquivos existentes não são alterados.',
  },
})

const isInstall = (args) => String(args?.action ?? '').trim().toLowerCase() === 'install'

/**
 * 설치 호출은 사람이 승인해야 돈다. 앞선 검사가 거절하면 그 거절을 따른다.
 * @param {{ name?: string, arguments?: object }} exec
 * @param {() => Promise<object>} next
 */
export async function askBeforeInstall(exec, next) {
  const decision = await next()
  if (exec?.name !== TOOL_NAME || !isInstall(exec?.arguments)) return decision
  if (decision?.kind === 'deny') return decision
  return INSTALL_ASK
}

/**
 * @param {{ status: () => string, install: () => Promise<string | { kind: string, text: string }> }} actions
 */
export function createSetupTool(actions) {
  return {
    name: TOOL_NAME,
    description:
      'Check or install the GPSM skill packs (gstack, pstack, superpowers, matt) for DeepSeek Harness. ' +
      'In DSH every GPSM skill is called by its /<pack>-<name> name (for example /gstack-review). ' +
      'Call action "status" when a GPSM guide marks a skill as not installed or as having no GPSM name yet, then tell the user what is missing and propose installing. ' +
      'Call action "install" to install; the user approves the call in DSH before it runs. Do not call "install" again after the user declines.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'install'], description: '"status" only reads; "install" downloads missing packs and adds the /<pack>-<name> skills.' },
      },
      required: ['action'],
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: { text: { type: 'string' }, ok: { type: 'boolean' } },
        required: ['text', 'ok'],
      },
      render: (_args, value) => [{ type: 'text', text: value.text }],
    },
    timeoutMs: 10 * 60_000,
    isConcurrencySafe: () => false,
    async execute(args) {
      if (!isInstall(args)) return { text: actions.status(), ok: true }
      const result = await actions.install()
      if (typeof result === 'string') return { text: result, ok: true }
      return { text: result?.text ?? '', ok: result?.kind !== 'error' }
    },
  }
}
