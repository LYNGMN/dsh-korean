// 전체 화면 보기의 확대·이동 계산. 화면과 무관한 순수 함수만 둔다.

export const MIN_SCALE = 0.1
export const MAX_SCALE = 8
export const STEP = 1.25

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/** 그림(content)을 틀(frame) 안에 여백을 두고 맞춘 상태. 원래 크기보다 키우는 건 2배까지만. */
export function fitView(content, frame, padding = 32) {
  const w = Math.max(1, content.width)
  const h = Math.max(1, content.height)
  const fw = Math.max(1, frame.width - padding * 2)
  const fh = Math.max(1, frame.height - padding * 2)
  const scale = clamp(Math.min(fw / w, fh / h, 2), MIN_SCALE, MAX_SCALE)
  return { scale, x: (frame.width - w * scale) / 2, y: (frame.height - h * scale) / 2 }
}

/** 틀 안의 점(px, py)을 고정한 채 배율을 nextScale로 바꾼다. */
export function zoomAt(view, nextScale, px, py) {
  const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE)
  const k = scale / view.scale
  return { scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k }
}

/** 휠 한 번의 배율 변화. 트랙패드 핀치(작은 delta)도 부드럽게. */
export function wheelFactor(deltaY, deltaMode = 0) {
  const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY
  return Math.exp(-clamp(pixels, -120, 120) * 0.0035)
}

/** 그림이 틀 밖으로 완전히 사라지지 않게 위치를 묶는다(최소 margin px는 보이게). */
export function keepVisible(view, content, frame, margin = 48) {
  const w = content.width * view.scale
  const h = content.height * view.scale
  return {
    scale: view.scale,
    x: clamp(view.x, margin - w, frame.width - margin),
    y: clamp(view.y, margin - h, frame.height - margin),
  }
}

/**
 * 채팅 안에서 보일 폭. 들어가면 원래 크기, 넘치면 줄이되 원래의 minRatio배 아래로는 줄이지 않고
 * 그 대신 가로로 밀어 보게 한다(글자가 너무 작아지지 않게).
 */
export function inlineWidth(natural, available, minRatio = 0.8) {
  if (!(natural > 0)) return available
  if (natural <= available) return natural
  return Math.max(available, natural * minRatio)
}
