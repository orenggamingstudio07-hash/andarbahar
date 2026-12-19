import assert from 'node:assert/strict'
import test from 'node:test'
import {
  dealerClipKey,
  dealerVideoMode,
  dealerVideoSrc,
  hasDealerVoice,
  shouldLoopDealerVideo,
  winModeForSide,
} from './dealerVideo.js'

test('welcome video plays before rounds start and once for every new round', () => {
  assert.equal(dealerVideoMode({ welcomePending: true, phase: 'betting', roundId: 'R1' }), 'welcome')
  assert.equal(dealerVideoMode({ phase: 'preview', roundId: 'R2' }), 'welcome')
  assert.equal(dealerVideoMode({ phase: 'betting', roundId: 'R2' }), 'welcome')
  assert.equal(shouldLoopDealerVideo('welcome'), false)
  assert.equal(hasDealerVoice('welcome'), true)
  const key = dealerClipKey('welcome', 'R2')
  assert.equal(dealerVideoMode({ phase: 'betting', roundId: 'R2', doneKeys: [key] }), 'idle')
  assert.equal(dealerVideoMode({ phase: 'preview', roundId: 'R3', doneKeys: [key] }), 'welcome')
})

test('idle video replays during clear/dealing and when welcome finishes', () => {
  assert.equal(dealerVideoMode({ welcomePending: false, phase: 'clear', winner: null }), 'idle')
  assert.equal(dealerVideoMode({ welcomePending: false, phase: 'preview', roundId: null }), 'idle')
  assert.equal(dealerVideoMode({ welcomePending: false, phase: 'dealing', roundId: 'R1' }), 'idle')
  assert.equal(shouldLoopDealerVideo('idle'), true)
  assert.equal(hasDealerVoice('idle'), false)
})

test('andar and bahar win videos play on matching results and hold until ended', () => {
  assert.equal(winModeForSide('ANDAR'), 'andarWin')
  assert.equal(winModeForSide('BAHAR'), 'baharWin')
  assert.equal(dealerVideoMode({ phase: 'result', roundId: 'R1', winner: 'ANDAR' }), 'andarWin')
  assert.equal(dealerVideoMode({ phase: 'result', roundId: 'R1', winner: 'BAHAR' }), 'baharWin')
  assert.equal(dealerVideoMode({ activeWinMode: 'andarWin', phase: 'clear', winner: null }), 'andarWin')
  assert.equal(dealerVideoMode({ activeWinMode: 'baharWin', phase: 'clear', winner: null }), 'baharWin')
  const key = dealerClipKey('andarWin', 'R1', 'ANDAR')
  assert.equal(dealerVideoMode({ phase: 'result', roundId: 'R1', winner: 'ANDAR', doneKeys: [key] }), 'idle')
  assert.equal(shouldLoopDealerVideo('andarWin'), false)
  assert.equal(shouldLoopDealerVideo('baharWin'), false)
  assert.equal(hasDealerVoice('andarWin'), true)
  assert.equal(hasDealerVoice('baharWin'), true)
})

test('video URLs respect base path', () => {
  assert.equal(dealerVideoSrc('welcome', '/'), '/videos/welcome.mp4')
  assert.equal(dealerVideoSrc('idle', '/game'), '/game/videos/dealer-idle.mp4')
  assert.equal(dealerVideoSrc('andarWin', '/game/'), '/game/videos/andar-wins.mp4')
  assert.equal(dealerVideoSrc('baharWin', '/'), '/videos/bahar-wins.mp4')
})
