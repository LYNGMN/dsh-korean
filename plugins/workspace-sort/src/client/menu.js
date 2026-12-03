// 작업 공간 우클릭 메뉴에 '정렬 기준' 하위 메뉴를 공식 메뉴 등록(ctx.contextMenus)으로 더한다.
// 고른 줄에는 체크 아이콘을, 나머지 줄에는 같은 크기의 빈 아이콘을 두어 글자 시작 위치를 맞춘다.
const SORT_ICON_KEY = 'dsh-workspace-sort.sort'
const CHECK_ICON_KEY = 'dsh-workspace-sort.check'
const BLANK_ICON_KEY = 'dsh-workspace-sort.blank'

const TEXT = {
  menu: '정렬 기준',
  updated: '마지막 업데이트',
  created: '생성 날짜',
  title: '이름',
  manual: '사용자 지정 순서',
  desc: '내림차순',
  asc: '오름차순',
}

const LINE = { stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round' }

function icon(name, ...paths) {
  return h('svg', {
    width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', strokeWidth: 1.5,
    'aria-hidden': 'true', 'data-icon': `dsh-workspace-sort-${name}`,
  }, ...paths.map(d => h('path', { d, ...LINE })))
}

// Lucide "arrow-down-up"·"check"(ISC)를 16칸에 맞췄다.
function SortIcon() {
  return icon('sort', 'm3 16 4 4 4-4', 'M7 20V4', 'm21 8-4-4-4 4', 'M17 4v16')
}

function CheckIcon() {
  return icon('check', 'M20 6 9 17l-5-5')
}

function BlankIcon() {
  return icon('blank')
}

const mark = selected => ({ key: selected ? CHECK_ICON_KEY : BLANK_ICON_KEY })

export function registerSortMenu(ctx, { sorter, available, created, menuSource }) {
  for (const [key, component] of [[SORT_ICON_KEY, SortIcon], [CHECK_ICON_KEY, CheckIcon], [BLANK_ICON_KEY, BlankIcon]]) {
    ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key }, component))
  }
  ctx.effect(() => ctx.contextMenus.register({
    id: 'dsh-workspace-sort.sort', target: 'workspace', order: 250,
    observe: () => [menuSource],
    resolve: ({ workspaceId }) => {
      if (!available()) return []
      created.prefetch()
      const setting = sorter.setting(workspaceId)
      const by = setting?.by ?? 'manual'
      const keyItem = id => ({
        id,
        label: TEXT[id],
        icon: mark(by === id),
        ...(id === 'created' && created.status() === 'failed' ? { disabled: true } : {}),
        run: () => { sorter.choose(workspaceId, id) },
      })
      const directionItem = (id, separatorBefore = false) => ({
        id,
        label: TEXT[id],
        icon: mark(setting?.direction === id),
        ...(separatorBefore ? { separatorBefore: true } : {}),
        ...(setting === undefined ? { disabled: true } : {}),
        run: () => { sorter.setDirection(workspaceId, id) },
      })
      return [{
        id: 'sort',
        label: TEXT.menu,
        icon: { key: SORT_ICON_KEY },
        children: [
          keyItem('updated'),
          keyItem('created'),
          keyItem('title'),
          keyItem('manual'),
          directionItem('desc', true),
          directionItem('asc'),
        ],
      }]
    },
  }), 'dsh-workspace-sort: menu')
}
