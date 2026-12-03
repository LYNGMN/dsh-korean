// Everyday Korean words for parts of a product, and the English words code usually names them with.
// The map engine matches English names only, so a request said in Korean is looked up through these.
// Words that fit nearly every request (파일, 코드, 함수, 데이터) are left out on purpose: they would match everything.
const WORDS = {
  로그인: 'login signin auth',
  로그아웃: 'logout signout',
  회원가입: 'signup register',
  가입: 'signup register',
  인증: 'auth verify',
  권한: 'permission role access',
  승인: 'approval approve',
  비밀번호: 'password',
  사용자: 'user',
  회원: 'user member account',
  계정: 'account',
  프로필: 'profile',
  세션: 'session',
  토큰: 'token',
  쿠키: 'cookie',

  화면: 'screen view page',
  페이지: 'page',
  버튼: 'button btn',
  메뉴: 'menu nav',
  사이드바: 'sidebar',
  헤더: 'header',
  푸터: 'footer',
  탭: 'tab',
  창: 'window',
  팝업: 'popup modal dialog',
  모달: 'modal dialog',
  대화상자: 'dialog modal',
  알림: 'notification notify alert toast',
  토스트: 'toast',
  목록: 'list',
  리스트: 'list',
  표: 'table',
  테이블: 'table',
  카드: 'card',
  폼: 'form',
  입력창: 'input field',
  입력: 'input',
  체크박스: 'checkbox',
  드롭다운: 'dropdown select',
  선택: 'select',
  토글: 'toggle switch',
  스위치: 'switch toggle',
  슬라이더: 'slider',
  링크: 'link',
  아이콘: 'icon',
  이미지: 'image img',
  사진: 'photo image',
  로고: 'logo',
  글꼴: 'font',
  폰트: 'font',
  글씨: 'font text',
  글자: 'text font',
  색: 'color',
  색상: 'color',
  색깔: 'color',
  테마: 'theme',
  다크모드: 'dark theme',
  어두운: 'dark theme',
  레이아웃: 'layout',
  스크롤: 'scroll',
  로딩: 'loading spinner',
  애니메이션: 'animation transition',
  단축키: 'shortcut keybinding hotkey',
  툴팁: 'tooltip',

  검색: 'search',
  필터: 'filter',
  정렬: 'sort',
  저장: 'save store',
  삭제: 'delete remove',
  복사: 'copy',
  붙여넣기: 'paste',
  업로드: 'upload',
  다운로드: 'download',
  내보내기: 'export',
  가져오기: 'import',
  공유: 'share',
  미리보기: 'preview',
  새로고침: 'refresh reload',
  되돌리기: 'undo revert',
  재설정: 'reset',
  초기화: 'reset init',
  동기화: 'sync',
  백업: 'backup',
  복원: 'restore',

  결제: 'payment pay checkout billing',
  주문: 'order',
  장바구니: 'cart',
  상품: 'product',
  가격: 'price',
  쿠폰: 'coupon',
  환불: 'refund',
  구독: 'subscribe subscription',
  배송: 'shipping delivery',

  설정: 'settings config preferences',
  환경설정: 'settings preferences config',
  옵션: 'option',
  언어: 'locale lang i18n',
  번역: 'translation i18n locale',
  메시지: 'message msg',
  채팅: 'chat',
  대화: 'chat conversation',
  댓글: 'comment',
  메일: 'mail email',
  이메일: 'email mail',
  날짜: 'date',
  시간: 'time',
  달력: 'calendar',
  캘린더: 'calendar',
  일정: 'schedule',
  차트: 'chart',
  그래프: 'graph chart',
  지도: 'map',
  기억: 'memory',
  요약: 'summary summarize',
  자막: 'transcript subtitle caption',
  영상: 'video',
  동영상: 'video',
  채널: 'channel',

  서버: 'server',
  캐시: 'cache',
  로그: 'log',
  대기열: 'queue',
  플러그인: 'plugin',
  스킬: 'skill',
  터미널: 'terminal',
  명령어: 'command',
  명령: 'command',
  배포: 'deploy',
  빌드: 'build',
  설치: 'install',
  업데이트: 'update',
}

const KEYS = Object.keys(WORDS).sort((a, b) => b.length - a.length)
const PARTICLE = /(?:을|를|이|가|은|는|에서|으로|로|과|와|의|에|도|만)$/u
const MAX_TERMS = 10

/** English lookup words for the Korean words in a request, in the order they appear; [] when it names nothing known. */
export function englishTermsOf(text) {
  if (typeof text !== 'string') return []
  const found = new Set()
  const add = key => { for (const word of WORDS[key].split(' ')) found.add(word) }
  for (const token of text.match(/[가-힣]+/gu) ?? []) {
    // A one-syllable word counts only as a whole word: "표" is a table, "표시" is not.
    const whole = token.replace(PARTICLE, '')
    if (whole.length === 1) {
      if (WORDS[whole]) add(whole)
      continue
    }
    for (let at = 0; at < token.length;) {
      const key = KEYS.find(candidate => candidate.length > 1 && token.startsWith(candidate, at))
      if (key) { add(key); at += key.length } else at += 1
    }
  }
  return [...found].slice(0, MAX_TERMS)
}
