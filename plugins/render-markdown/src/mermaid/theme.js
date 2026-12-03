// DSH 테마 토큰 → Mermaid 설정. 화면(React)·DSH 서비스와 무관한 순수 함수만 둔다.

/** DSH 테마 토큰과, 토큰이 없을 때(미리 보기·옛 판) 쓸 밝음·어두움 기본값. */
export const TOKENS = {
  surface: ['--dsw-alias-markdown-code-block', 'rgb(249, 250, 251)', 'rgb(27, 27, 28)'],
  base: ['--dsw-alias-bg-base', 'rgb(255, 255, 255)', 'rgb(21, 21, 23)'],
  layer: ['--dsw-alias-bg-layer-1', 'rgb(255, 255, 255)', 'rgb(35, 35, 36)'],
  text: ['--dsw-alias-label-primary', 'rgb(15, 17, 21)', 'rgb(249, 250, 251)'],
  muted: ['--dsw-alias-label-secondary', 'rgb(97, 102, 107)', 'rgb(207, 211, 214)'],
  faint: ['--dsw-alias-label-tertiary', 'rgb(129, 133, 140)', 'rgb(173, 178, 184)'],
  border: ['--dsw-alias-border-l2', 'rgba(0, 0, 0, 0.1)', 'rgba(255, 255, 255, 0.12)'],
  accent: ['--dsw-alias-state-business-primary', 'rgb(65, 118, 230)', 'rgb(122, 170, 255)'],
  tint: ['--dsw-alias-state-business-tertiary', 'rgb(228, 237, 253)', 'rgb(52, 65, 91)'],
  error: ['--dsw-alias-state-error-primary', 'rgb(236, 19, 19)', 'rgb(242, 90, 90)'],
}

const FALLBACK_FONT = '-apple-system, BlinkMacSystemFont, "Pretendard", "Apple SD Gothic Neo", "Segoe UI", sans-serif'

/** `#rgb`·`#rrggbb`·`rgb()`·`rgba()` 글자 → {r,g,b,a}. 읽지 못하면 null. */
export function parseColor(text) {
  const value = String(text ?? '').trim()
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)
  if (m) {
    const hex = m[1].length === 3 ? m[1].replace(/./g, c => c + c) : m[1]
    return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16), a: 1 }
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(value)
  if (!m) return null
  let a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
  if (!Number.isFinite(a)) a = 1
  return { r: +m[1], g: +m[2], b: +m[3], a: Math.max(0, Math.min(1, a)) }
}

const hex2 = n => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')
export const toHex = ({ r, g, b }) => `#${hex2(r)}${hex2(g)}${hex2(b)}`

/** 반투명 색을 바탕색 위에 얹은 불투명 색. Mermaid(khroma)가 투명도를 섞어 계산하지 않게 미리 섞는다. */
export function over(color, background) {
  const a = color.a
  return { r: color.r * a + background.r * (1 - a), g: color.g * a + background.g * (1 - a), b: color.b * a + background.b * (1 - a), a: 1 }
}

/** 두 색을 t(0~1)만큼 섞는다. */
export function mix(a, b, t) {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t, a: 1 }
}

/**
 * 계산된 스타일에서 팔레트를 읽는다.
 * @param {(name: string) => string} read - CSS 변수 값을 돌려주는 함수(getComputedStyle(body).getPropertyValue)
 * @param {boolean} dark - DSH가 어두운 테마인지(body[data-ds-dark-theme])
 * @param {string} [font] - 본문 글꼴
 */
export function readPalette(read, dark, font) {
  const raw = {}
  for (const [key, [name, light, darkValue]] of Object.entries(TOKENS)) {
    raw[key] = parseColor(read(name)) ?? parseColor(dark ? darkValue : light)
  }
  const surface = over(raw.surface, dark ? parseColor(TOKENS.base[2]) : parseColor(TOKENS.base[1]))
  const solid = key => toHex(over(raw[key], surface))
  return {
    dark,
    font: font && font.trim() ? font : FALLBACK_FONT,
    surface: toHex(surface),
    layer: solid('layer'),
    text: solid('text'),
    muted: solid('muted'),
    faint: solid('faint'),
    border: solid('border'),
    accent: solid('accent'),
    tint: solid('tint'),
    error: solid('error'),
    // 노드 바탕: 강조색을 바탕에 아주 조금 섞어 카드처럼 떠 보이게 한다.
    node: toHex(mix(over(raw.tint, surface), over(raw.layer, surface), dark ? 0.35 : 0.45)),
    // 묶음(subgraph) 바탕: 노드보다 한 단계 옅게.
    cluster: toHex(mix(surface, over(raw.text, surface), dark ? 0.04 : 0.025)),
    line: toHex(mix(over(raw.faint, surface), over(raw.muted, surface), 0.35)),
  }
}

/** 같은 팔레트면 같은 값. 렌더 결과를 기억할 때 열쇠로 쓴다. */
export const paletteKey = p => [p.dark ? 'd' : 'l', p.surface, p.node, p.text, p.accent, p.line, p.font].join('|')

/** 지시문(%%{init}%%·front matter)이 바꾸지 못하게 막는 설정 키. */
export const SECURE_KEYS = [
  'secure', 'securityLevel', 'startOnLoad', 'maxTextSize', 'maxEdges', 'suppressErrorRendering',
  'htmlLabels', 'dompurifyConfig', 'theme', 'themeVariables', 'themeCSS', 'darkMode', 'fontFamily', 'altFontFamily',
]

export const MAX_TEXT = 50000
export const MAX_EDGES = 500

/**
 * Mermaid 그림 안에만 적용되는 다듬기 CSS. base 테마의 순서도 사각형은 모서리가 각져서 둥글게 만들고,
 * 선 굵기와 묶음 제목을 차분하게 맞춘다. (SVG의 rx·ry는 CSS 속성으로도 바꿀 수 있다.)
 */
export function themeCss(p) {
  return [
    '.node rect.basic, .node rect.label-container { rx: 8px; ry: 8px; }',
    '.cluster rect { rx: 12px; ry: 12px; }',
    '.cluster-label, .cluster-label span, .cluster-label p { font-weight: 600; }',
    `.edgeLabel, .edgeLabel p, .edgeLabel span { color: ${p.muted}; }`,
    '.flowchart-link { stroke-width: 1.4px; }',
    // 원형 차트 조각 글자는 조각 색 위에 놓이므로 진하게.
    '.pieCircle { stroke-linejoin: round; }',
    `.slice { fill: ${p.dark ? '#f9fafb' : '#0f1115'}; font-weight: 600; }`,
  ].join('\n')
}

/**
 * 종류를 구분하는 색(원형 차트 조각, 마인드맵 가지, 타임라인 칸, Git 가지).
 * DSH 파란색에서 시작해 색상환을 고르게 돈다. 밝음은 중간 밝기(진한 글자), 어두움은 낮은 밝기(밝은 글자).
 */
export const CATEGORICAL = {
  light: ['#7ea6f2', '#5fbfae', '#f2bd5e', '#ae97ec', '#f29a88', '#8cc77a', '#ec9cc4', '#9aa7bc', '#6cc0e0', '#c4be6a', '#8f96e6', '#d3a881'],
  dark: ['#3d63b0', '#2f8175', '#9c6f22', '#6b58ab', '#a8553f', '#4f8541', '#9c5079', '#5a667c', '#2e7a99', '#7a7533', '#5057a6', '#83603f'],
}

function categorical(p) {
  const colors = p.dark ? CATEGORICAL.dark : CATEGORICAL.light
  const label = p.dark ? '#f9fafb' : '#0f1115'
  const vars = {}
  colors.forEach((c, i) => {
    vars[`pie${i + 1}`] = c
    vars[`cScale${i}`] = c
    vars[`cScaleLabel${i}`] = label
    vars[`cScalePeer${i}`] = c
    if (i < 8) {
      vars[`git${i}`] = c
      vars[`gitBranchLabel${i}`] = label
      vars[`fillType${i}`] = c
    }
  })
  return vars
}

/** 팔레트 → mermaid.initialize 설정. */
export function mermaidConfig(p) {
  const fontSize = '14px'
  return {
    startOnLoad: false,
    securityLevel: 'strict',
    suppressErrorRendering: true,
    maxTextSize: MAX_TEXT,
    maxEdges: MAX_EDGES,
    secure: SECURE_KEYS,
    deterministicIds: false,
    theme: 'base',
    look: 'neo',
    darkMode: p.dark,
    fontFamily: p.font,
    htmlLabels: true,
    themeCSS: themeCss(p),
    themeVariables: {
      darkMode: p.dark,
      background: p.surface,
      fontFamily: p.font,
      fontSize,
      dropShadow: 'none',
      useGradient: false,
      radius: 8,
      strokeWidth: 1.25,
      primaryColor: p.node,
      primaryTextColor: p.text,
      primaryBorderColor: p.accent,
      secondaryColor: p.cluster,
      secondaryTextColor: p.text,
      secondaryBorderColor: p.border,
      tertiaryColor: p.layer,
      tertiaryTextColor: p.text,
      tertiaryBorderColor: p.border,
      mainBkg: p.node,
      nodeBkg: p.node,
      nodeBorder: p.accent,
      nodeTextColor: p.text,
      textColor: p.text,
      titleColor: p.text,
      lineColor: p.line,
      arrowheadColor: p.line,
      defaultLinkColor: p.line,
      edgeLabelBackground: p.surface,
      clusterBkg: p.cluster,
      clusterBorder: p.border,
      noteBkgColor: p.layer,
      noteTextColor: p.text,
      noteBorderColor: p.border,
      actorBkg: p.node,
      actorBorder: p.accent,
      actorTextColor: p.text,
      actorLineColor: p.line,
      signalColor: p.muted,
      signalTextColor: p.text,
      labelBoxBkgColor: p.node,
      labelBoxBorderColor: p.accent,
      labelTextColor: p.text,
      loopTextColor: p.text,
      activationBkgColor: p.cluster,
      activationBorderColor: p.accent,
      sequenceNumberColor: p.surface,
      errorBkgColor: p.surface,
      errorTextColor: p.error,
      // 원형 차트
      pieStrokeColor: p.surface,
      pieStrokeWidth: '2px',
      pieOuterStrokeColor: p.border,
      pieOuterStrokeWidth: '1px',
      pieOpacity: '1',
      pieTitleTextSize: '16px',
      pieTitleTextColor: p.text,
      pieSectionTextSize: '13px',
      pieSectionTextColor: p.dark ? '#f9fafb' : '#0f1115',
      pieLegendTextSize: '13px',
      pieLegendTextColor: p.text,
      // 간트 차트
      gridColor: p.border,
      sectionBkgColor: p.cluster,
      altSectionBkgColor: p.surface,
      sectionBkgColor2: p.cluster,
      taskBkgColor: p.node,
      taskBorderColor: p.accent,
      taskTextColor: p.text,
      taskTextLightColor: p.text,
      taskTextDarkColor: p.text,
      taskTextOutsideColor: p.text,
      activeTaskBkgColor: p.tint,
      activeTaskBorderColor: p.accent,
      doneTaskBkgColor: p.cluster,
      doneTaskBorderColor: p.faint,
      critBkgColor: p.dark ? '#5a2a2a' : '#fde8e8',
      critBorderColor: p.error,
      todayLineColor: p.error,
      excludeBkgColor: p.cluster,
      ...categorical(p),
    },
    flowchart: { padding: 14, nodeSpacing: 44, rankSpacing: 52, wrappingWidth: 220, subGraphTitleMargin: { top: 4, bottom: 8 } },
    sequence: {
      useMaxWidth: true, mirrorActors: false, width: 120, height: 44, actorMargin: 48, boxMargin: 8,
      messageFontSize: 14, actorFontSize: 14, noteFontSize: 13, messageMargin: 36,
    },
    gantt: { useWidth: 720, barHeight: 22, barGap: 6, topPadding: 48, leftPadding: 80, fontSize: 12, sectionFontSize: 12, gridLineStartPadding: 32 },
    pie: { textPosition: 0.7 },
  }
}
