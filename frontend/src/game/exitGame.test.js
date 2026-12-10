import assert from 'node:assert/strict'
import test from 'node:test'
import { exitGame } from './exitGame.js'

test('exit returns to the lobby url', () => {
  const target = { location: { href: '' }, top: null }
  target.top = target

  exitGame('https://lobby.example/home', target)

  assert.equal(target.location.href, 'https://lobby.example/home')
})

test('exit closes the window when the lobby url is missing', () => {
  let closed = false
  exitGame('', { close: () => { closed = true }, location: { href: '' } })
  assert.equal(closed, true)
})

test('exit falls back when the top frame blocks navigation', () => {
  const target = {
    location: { href: '' },
    get top() {
      throw new Error('blocked')
    },
  }

  exitGame('https://lobby.example/home', target)

  assert.equal(target.location.href, 'https://lobby.example/home')
})
