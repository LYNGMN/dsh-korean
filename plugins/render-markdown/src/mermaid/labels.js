// 화면 글자. DSH 언어 설정(ctx.locale)에 등록하고, 등록이 안 되면 한국어를 쓴다.

export const NS = 'dsh-mermaid'

const KIND_KO = {
  flowchart: '순서도', sequence: '시퀀스 다이어그램', class: '클래스 다이어그램', state: '상태 다이어그램',
  er: 'ER 다이어그램', gantt: '간트 차트', pie: '원형 차트', mindmap: '마인드맵', timeline: '타임라인',
  journey: '사용자 여정', git: 'Git 그래프', quadrant: '사분면 차트', xy: 'XY 차트', sankey: '생키 다이어그램',
  requirement: '요구사항 다이어그램', c4: 'C4 다이어그램', block: '블록 다이어그램', packet: '패킷 다이어그램',
  architecture: '아키텍처 다이어그램', kanban: '칸반', radar: '레이더 차트', treemap: '트리맵', venn: '벤 다이어그램',
  usecase: '유스케이스 다이어그램', zenuml: 'ZenUML 시퀀스', diagram: '다이어그램',
}
const KIND_EN = {
  flowchart: 'Flowchart', sequence: 'Sequence diagram', class: 'Class diagram', state: 'State diagram',
  er: 'ER diagram', gantt: 'Gantt chart', pie: 'Pie chart', mindmap: 'Mind map', timeline: 'Timeline',
  journey: 'User journey', git: 'Git graph', quadrant: 'Quadrant chart', xy: 'XY chart', sankey: 'Sankey diagram',
  requirement: 'Requirement diagram', c4: 'C4 diagram', block: 'Block diagram', packet: 'Packet diagram',
  architecture: 'Architecture diagram', kanban: 'Kanban', radar: 'Radar chart', treemap: 'Treemap', venn: 'Venn diagram',
  usecase: 'Use case diagram', zenuml: 'ZenUML sequence', diagram: 'Diagram',
}

const prefixed = (prefix, map) => Object.fromEntries(Object.entries(map).map(([k, v]) => [`${prefix}.${k}`, v]))

export const ko = {
  ...prefixed('kind', KIND_KO),
  'view.group': '보기 방식',
  'view.diagram': '그림',
  'view.code': '코드',
  'action.copy': '코드 복사',
  'action.copied': '복사했어요',
  'action.copyFailed': '복사하지 못했어요',
  'action.save': '저장',
  'action.saveMenu': '저장·내보내기',
  'action.copyImage': '이미지로 복사 (PNG)',
  'action.imageCopied': '이미지를 복사했어요',
  'action.saveSvg': 'SVG 파일로 저장',
  'action.savePng': 'PNG 파일로 저장',
  'action.saveSource': 'Mermaid 원문 저장 (.mmd)',
  'action.saved': '{name} 파일을 저장했어요',
  'action.saveFailed': '저장하지 못했어요',
  'action.expand': '전체 화면으로 보기',
  'state.loading': '다이어그램을 그리는 중…',
  'state.streaming': '답변이 끝나면 다이어그램으로 그려요',
  'state.loadFailed': 'Mermaid를 불러오지 못해 코드로 보여 드려요.',
  'state.retry': '다시 시도',
  'error.title': '다이어그램을 그리지 못했어요',
  'error.hint': '문법 오류가 있는 것 같아요. 아래 원문에서 표시한 줄을 확인해 보세요.',
  'error.line': '{line}번째 줄',
  'error.tooBig': '다이어그램이 너무 커서 그리지 않았어요(글자 {max}자까지).',
  'a11y.diagram': '{kind} 다이어그램. 코드 보기에서 원문을 읽을 수 있어요.',
  'a11y.openHint': '누르면 전체 화면으로 열려요',
  'viewer.title': '{kind} 전체 화면',
  'viewer.zoomIn': '확대',
  'viewer.zoomOut': '축소',
  'viewer.fit': '화면에 맞추기',
  'viewer.actual': '실제 크기(100%)',
  'viewer.close': '닫기',
  'viewer.help': '드래그·화살표로 이동, Ctrl+휠·+/− 키로 확대·축소, 0은 화면에 맞추기, Esc는 닫기',
}

export const en = {
  ...prefixed('kind', KIND_EN),
  'view.group': 'View',
  'view.diagram': 'Diagram',
  'view.code': 'Code',
  'action.copy': 'Copy code',
  'action.copied': 'Copied',
  'action.copyFailed': 'Could not copy',
  'action.save': 'Save',
  'action.saveMenu': 'Save and export',
  'action.copyImage': 'Copy as image (PNG)',
  'action.imageCopied': 'Image copied',
  'action.saveSvg': 'Save as SVG',
  'action.savePng': 'Save as PNG',
  'action.saveSource': 'Save Mermaid source (.mmd)',
  'action.saved': 'Saved {name}',
  'action.saveFailed': 'Could not save',
  'action.expand': 'Open full screen',
  'state.loading': 'Drawing the diagram…',
  'state.streaming': 'The diagram is drawn when the answer finishes',
  'state.loadFailed': 'Could not load Mermaid, so the code is shown.',
  'state.retry': 'Try again',
  'error.title': 'Could not draw the diagram',
  'error.hint': 'There seems to be a syntax error. Check the marked line in the source below.',
  'error.line': 'line {line}',
  'error.tooBig': 'The diagram is too large to draw (up to {max} characters).',
  'a11y.diagram': '{kind}. The source is available in the code view.',
  'a11y.openHint': 'Opens full screen',
  'viewer.title': '{kind}, full screen',
  'viewer.zoomIn': 'Zoom in',
  'viewer.zoomOut': 'Zoom out',
  'viewer.fit': 'Fit to screen',
  'viewer.actual': 'Actual size (100%)',
  'viewer.close': 'Close',
  'viewer.help': 'Drag or use arrow keys to move, Ctrl+wheel or +/− to zoom, 0 to fit, Esc to close',
}

const fill = (template, params) => String(template).replace(/\{(\w+)\}/g, (m, k) => (params && k in params ? String(params[k]) : m))

/** DSH 번역 함수가 없거나 키를 모를 때도 글자가 나오게 감싼다. */
export function translator(t, fallback = ko) {
  return (key, params) => {
    let value
    try { value = typeof t === 'function' ? t(key, params) : undefined } catch { value = undefined }
    if (typeof value !== 'string' || value === '' || value === key || value.endsWith(`.${key}`)) value = fill(fallback[key] ?? key, params)
    return value
  }
}
