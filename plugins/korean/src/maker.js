// 제작자: 키트 플러그인의 상세 화면 맨 아래(소스 아래)에 DSH Korean 구역과 제작자 이름·연락처를 보여 준다.
//
// DSH 플러그인 화면은 다른 플러그인이 상세 화면 아래에 구역을 더하는 자리(plugins.detail.section)를 연다.
// 키트 패키지(@dsh-korean/<폴더>)의 상세 화면에만 그린다. 따로 까는 앱(@dsh-korean/app-*)은 스스로 그린다.
//
// 이 파일은 scripts/build.mjs가 lib/client.js 안에 그대로 넣는다. 함수 하나만 둔다.
function maker(require) {
  const NS = 'dshKoreanMaker'
  const SCOPE = '@dsh-korean/'
  const APP_SCOPE = '@dsh-korean/app-'

  // 한국어 화면은 한글 이름 뒤에 한자를, 다른 언어 화면은 그 언어로 쓴 이름 뒤에 한글 본명을 둔다.
  // 일본어·번체 중국어는 DSH에 그 언어를 더하는 언어팩이 있을 때 보인다.
  const LINKS = [
    { label: 'GitHub', text: '@LYNGMN', href: 'https://github.com/LYNGMN' },
    { label: 'X', text: '@LYNGMN', href: 'https://x.com/LYNGMN' },
    { label: 'Bluesky', text: '@dev.youngmin.kr', href: 'https://bsky.app/profile/dev.youngmin.kr' }
  ]

  // DSH Korean: 키트를 내는 GitHub 단체와 커뮤니티. Discord는 아직 없어 주소 없이 자리만 둔다.
  const COMMUNITY_TITLE = 'DSH Korean'
  const COMMUNITY_LINKS = [
    { label: 'GitHub', text: '@dsh-korean', href: 'https://github.com/dsh-korean' },
    { label: 'Discord' }
  ]

  const en = { title: 'Maker', name: 'Name', maker: 'Youngmin Lee (이영민)' }
  const zh = { title: '开发者', name: '名字', maker: '李荣敏 (이영민)' }
  const ko = { title: '제작자', name: '이름', maker: '이영민 (李榮敏)' }
  const ja = { title: '制作者', name: '名前', maker: '李栄敏 (이영민)' }
  const zhTW = { title: '開發者', name: '名字', maker: '李榮敏 (이영민)' }
  const DICTIONARIES = { en, zh, ko, ja, 'zh-TW': zhTW }

  // 상세 화면 "소스" 구역과 같은 간격·선·글자 크기를 쓴다.
  const STYLE = `
.dshmaker{display:flex;flex-direction:column;gap:12px}
.dshmaker-title{margin:0;font-size:14px;line-height:20px;font-weight:500}
.dshmaker-facts{margin:0}
.dshmaker-facts div{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:44px;padding:8px 2px;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dshmaker-facts dt{flex:none;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.dshmaker-facts dd{min-width:0;margin:0;font-size:13px;line-height:20px;text-align:end;overflow-wrap:anywhere}
.dshmaker-facts a{display:inline-flex;align-items:center;min-height:44px;color:var(--dsw-alias-link,#2563eb);text-decoration:none}
.dshmaker-facts a:hover{text-decoration:underline}
.dshmaker-facts a:focus-visible{outline:2px solid var(--dsw-alias-link,#2563eb);outline-offset:2px;border-radius:4px}
`

  /** 이 상세 화면에 제작자 구역을 그릴지. 키트 패키지 화면과 그 구성 요소 줄 화면에서 그린다. */
  function showsFor(subject) {
    if (!subject || (subject.kind !== 'bundle' && subject.kind !== 'row')) return false
    const name = subject.pkg?.name
    return typeof name === 'string' && name.startsWith(SCOPE) && !name.startsWith(APP_SCOPE)
  }

  function component(React) {
    const h = React.createElement
    const linkRow = (link) => h(
      'div',
      { key: link.label },
      h('dt', null, link.label),
      h('dd', null, link.href
        ? h('a', { href: link.href, target: '_blank', rel: 'noreferrer', 'aria-label': `${link.label} ${link.text}` }, `${link.text} ↗`)
        : null)
    )
    function CommunitySection({ subject }) {
      if (!showsFor(subject)) return null
      return h(
        'section',
        { className: 'dshmaker', 'data-dsh-community': '' },
        h('h4', { className: 'dshmaker-title' }, COMMUNITY_TITLE),
        h('dl', { className: 'dshmaker-facts' }, COMMUNITY_LINKS.map(linkRow))
      )
    }
    function MakerSection({ subject, t }) {
      if (!showsFor(subject)) return null
      return h(
        'section',
        { className: 'dshmaker', 'data-dsh-maker': '' },
        h('h4', { className: 'dshmaker-title' }, t('title')),
        h(
          'dl',
          { className: 'dshmaker-facts' },
          h('div', null, h('dt', null, t('name')), h('dd', null, t('maker'))),
          LINKS.map(linkRow)
        )
      )
    }
    return { CommunitySection, MakerSection }
  }

  return {
    inject: ['slots', 'locale'],
    // 시험에서 화면 없이 확인할 수 있게 내놓는다.
    internals: { COMMUNITY_LINKS, DICTIONARIES, LINKS, STYLE, component, showsFor },
    apply(ctx) {
      const { CommunitySection, MakerSection } = component(require('react'))
      ctx.effect(() => ctx.locale.register(NS, DICTIONARIES), 'maker: dictionaries')
      ctx.effect(() => {
        const style = document.createElement('style')
        style.textContent = STYLE
        document.head.append(style)
        return () => style.remove()
      }, 'maker: styles')
      ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'dsh-korean-community',
        order: 999
      }, CommunitySection))
      ctx.slots.inject('plugins.detail.section', () => ctx.slots.register({
        name: 'plugins.detail.section',
        id: 'dsh-korean-maker',
        order: 1000,
        locale: NS
      }, MakerSection))
    }
  }
}
