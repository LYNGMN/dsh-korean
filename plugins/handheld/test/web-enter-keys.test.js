import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sendsOnEnter } from '../web/src/lib/enter-keys.js'

const key = (over = {}) => ({ key: 'Enter', keyCode: 13, metaKey: false, ctrlKey: false, ...over })

test('plain Enter leaves the browser to insert a line break, including with the old send preference', () => {
  assert.equal(sendsOnEnter(key({ enterKey: 'send' })), false)
  assert.equal(sendsOnEnter(key({ shiftKey: true })), false)
  assert.equal(sendsOnEnter(key({ key: 'a' })), false)
})

test('only an explicit Cmd or Ctrl+Enter shortcut sends', () => {
  assert.equal(sendsOnEnter(key({ metaKey: true })), true)
  assert.equal(sendsOnEnter(key({ ctrlKey: true })), true)
  assert.equal(sendsOnEnter(key({ metaKey: true, ctrlKey: true })), false)
  assert.equal(sendsOnEnter(key({ metaKey: true, shiftKey: true })), false)
  assert.equal(sendsOnEnter(key({ metaKey: true, repeat: true })), false)
})

test('an IME confirmation, including Safari keyCode 229 after compositionend, never sends', () => {
  assert.equal(sendsOnEnter(key({ metaKey: true, isComposing: true })), false)
  assert.equal(sendsOnEnter(key({ ctrlKey: true }), true), false)
  assert.equal(sendsOnEnter(key({ metaKey: true, keyCode: 229 })), false)
})
