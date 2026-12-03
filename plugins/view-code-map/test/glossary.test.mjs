import assert from 'node:assert/strict'
import test from 'node:test'
import { textQueryOf } from '../lib/engine.js'
import { englishTermsOf } from '../lib/glossary.js'

const has = (text, ...words) => { for (const word of words) assert.ok(englishTermsOf(text).includes(word), text + ' → ' + word) }

test('일상 한국어 낱말을 코드에서 쓰는 영어 낱말로 옮긴다', () => {
  has('로그인 버튼 눌러도 반응이 없어', 'login', 'button')
  has('회원가입하면 흰 화면만 나와', 'signup', 'screen')
  has('결제가 안 돼요', 'payment', 'checkout')
  has('설정값을 다시 불러와', 'settings', 'config')
  has('로그인버튼', 'login', 'button')
  has('비밀번호 재설정 메일', 'password', 'reset', 'email')
  assert.equal(englishTermsOf('로그인 화면').includes('log'), false, '긴 낱말이 먼저다(로그인 ≠ 로그)')
})

test('모르는 낱말과 한 글자 낱말의 일부는 옮기지 않는다', () => {
  assert.deepEqual(englishTermsOf('오늘 날씨가 좋네요'), [])
  assert.deepEqual(englishTermsOf('표시가 이상해'), [], '표시는 표가 아니다')
  assert.deepEqual(englishTermsOf('탭이 안 눌려'), ['tab'])
  assert.deepEqual(englishTermsOf(''), [])
  assert.ok(englishTermsOf('로그인 로그아웃 회원가입 결제 설정 알림 메뉴 목록 이미지 아이콘 검색').length <= 10)
})

test('엔진에는 영어 낱말만 보내고, 보낼 영어가 없으면 아무것도 보내지 않는다', () => {
  const korean = textQueryOf('로그인 버튼 눌러도 반응이 없어')
  assert.match(korean, /\blogin\b/)
  assert.match(korean, /\bbutton\b/)
  assert.doesNotMatch(korean, /[^\x00-\x7f]/u)
  assert.equal(textQueryOf('오늘 날씨가 좋네요'), '')
  assert.equal(textQueryOf('눌러도 반응이 없어'), '')
  assert.match(textQueryOf('checkout 화면이 이상해'), /^checkout\b.*\bscreen\b/)
})
