// Lucide 아이콘(ISC License, https://lucide.dev, lucide-static 1.79.0)을 24칸 그대로 옮겼다.
import React from 'react'

const PATHS = {
  copy: [['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }], ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]],
  check: [['path', { d: 'M20 6 9 17l-5-5' }]],
  expand: [['path', { d: 'M15 3h6v6' }], ['path', { d: 'm21 3-7 7' }], ['path', { d: 'm3 21 7-7' }], ['path', { d: 'M9 21H3v-6' }]],
  // 광학 보정: 아래쪽 받침 때문에 눈에 보이는 중심이 1px쯤 아래로 쏠려 전체를 1.5칸 올렸다.
  download: [['path', { d: 'M12 13.5V1.5' }], ['path', { d: 'M21 13.5v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }], ['path', { d: 'm7 8.5 5 5 5-5' }]],
  image: [['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2 }], ['circle', { cx: 9, cy: 9, r: 2 }], ['path', { d: 'm21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21' }]],
  fileImage: [['path', { d: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z' }], ['path', { d: 'M14 2v5a1 1 0 0 0 1 1h5' }], ['circle', { cx: 10, cy: 12, r: 2 }], ['path', { d: 'm20 17-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22' }]],
  fileCode: [['path', { d: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z' }], ['path', { d: 'M14 2v5a1 1 0 0 0 1 1h5' }], ['path', { d: 'M10 12.5 8 15l2 2.5' }], ['path', { d: 'm14 12.5 2 2.5-2 2.5' }]],
  fileDown: [['path', { d: 'M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z' }], ['path', { d: 'M14 2v5a1 1 0 0 0 1 1h5' }], ['path', { d: 'M12 18v-6' }], ['path', { d: 'm9 15 3 3 3-3' }]],
  x: [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]],
  zoomIn: [['circle', { cx: 11, cy: 11, r: 8 }], ['line', { x1: 21, x2: 16.65, y1: 21, y2: 16.65 }], ['line', { x1: 11, x2: 11, y1: 8, y2: 14 }], ['line', { x1: 8, x2: 14, y1: 11, y2: 11 }]],
  zoomOut: [['circle', { cx: 11, cy: 11, r: 8 }], ['line', { x1: 21, x2: 16.65, y1: 21, y2: 16.65 }], ['line', { x1: 8, x2: 14, y1: 11, y2: 11 }]],
  fit: [['path', { d: 'M3 7V5a2 2 0 0 1 2-2h2' }], ['path', { d: 'M17 3h2a2 2 0 0 1 2 2v2' }], ['path', { d: 'M21 17v2a2 2 0 0 1-2 2h-2' }], ['path', { d: 'M7 21H5a2 2 0 0 1-2-2v-2' }]],
  retry: [['path', { d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8' }], ['path', { d: 'M21 3v5h-5' }], ['path', { d: 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16' }], ['path', { d: 'M8 16H3v5' }]],
  alert: [['path', { d: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' }], ['path', { d: 'M12 9v4' }], ['path', { d: 'M12 17h.01' }]],
  workflow: [['rect', { width: 8, height: 8, x: 3, y: 3, rx: 2 }], ['path', { d: 'M7 11v4a2 2 0 0 0 2 2h4' }], ['rect', { width: 8, height: 8, x: 13, y: 13, rx: 2 }]],
}

/** 아이콘 하나. 크기는 CSS(.dshm-icon)가 정한다. 광학 보정은 안쪽 <g>에 걸어 상자 크기(16px)는 그대로 둔다. */
export function Icon({ name }) {
  const parts = PATHS[name] ?? []
  return (
    <svg className="dshm-icon" data-icon={name} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <g>{parts.map(([tag, attrs], i) => React.createElement(tag, { key: i, ...attrs }))}</g>
    </svg>
  )
}
