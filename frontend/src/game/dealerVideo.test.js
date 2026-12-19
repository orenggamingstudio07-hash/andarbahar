import assert from 'node:assert/strict'
import test from 'node:test'
import {
  DEALER_VIDEO_DURATION_MS,
  dealerAudioSrc,
  dealerVideoSrc,
  hasDealerVoice,
  resolveDealerPlayback,
  shouldLoopDealerVideo,
} from './dealerVideo.js'

const round = {
  roundId: 'R100',
  status: 'BEFORE_START',
  bettingOpensAt: '2026-12-19T10:00:03.000Z',
  bettingClosesAt: '2026-12-19T10:00:28.000Z',
}

const finishedRound = {
  ...round,
  status: 'FINISHED',
  winner: 'ANDAR',
  animationEndsAt: '2026-12-19T10:00:34.000Z',
  resultEndsAt: '2026-12-19T10:00:39.000Z',
  nextRoundAt: '2026-12-19T10:00:44.000Z',
}

test('new and existing players see the exact same welcome video timestamp', () => {
  const start = Date.parse('2026-12-19T10:00:00.000Z')
  const early = resolveDealerPlayback(round, start + 500)
  const late = resolveDealerPlayback(round, start + 4500)
  const after = resolveDealerPlayback(round, start + 8000)

  assert.equal(early.mode, 'welcome')
  assert.equal(early.key, 'R100:welcome')
  assert.equal(early.offsetSec, 0.5)
  assert.equal(hasDealerVoice('welcome'), true)
  assert.equal(shouldLoopDealerVideo('welcome'), false)

  // A player joining 4.5s into the round jumps right to 4.5s instead of 0s
  assert.equal(late.mode, 'welcome')
  assert.equal(late.offsetSec, 4.5)

  // After 8s, everyone transitions cleanly to idle together
  assert.equal(after.mode, 'idle')
  assert.equal(shouldLoopDealerVideo('idle'), true)
  assert.equal(hasDealerVoice('idle'), false)
})

test('win videos sync to server animationEndsAt for late joiners and return to idle after 8s', () => {
  const winStart = Date.parse(finishedRound.animationEndsAt)
  const atStart = resolveDealerPlayback(finishedRound, winStart + 200)
  const midJoin = resolveDealerPlayback(finishedRound, winStart + 4200)
  const finished = resolveDealerPlayback(finishedRound, winStart + DEALER_VIDEO_DURATION_MS.andarWin)

  assert.equal(atStart.mode, 'andarWin')
  assert.equal(atStart.offsetSec, 0.2)
  assert.equal(midJoin.mode, 'andarWin')
  assert.equal(midJoin.offsetSec, 4.2)
  assert.equal(finished.mode, 'idle')

  const bahar = resolveDealerPlayback({ ...finishedRound, winner: 'BAHAR' }, winStart + 3100)
  assert.equal(bahar.mode, 'baharWin')
  assert.equal(bahar.offsetSec, 3.1)
  assert.equal(hasDealerVoice('baharWin'), true)
})

test('idle video wraps deterministically from the server clock when no round is loaded', () => {
  const a = resolveDealerPlayback(null, 10000)
  const b = resolveDealerPlayback(null, 10000 + DEALER_VIDEO_DURATION_MS.idle)
  assert.equal(a.mode, 'idle')
  assert.equal(b.mode, 'idle')
  assert.equal(a.offsetSec, b.offsetSec)
})

test('video URLs respect base path', () => {
  assert.equal(dealerVideoSrc('welcome', '/'), '/videos/welcome.mp4')
  assert.equal(dealerVideoSrc('idle', '/game'), '/game/videos/dealer-idle.mp4')
  assert.equal(dealerVideoSrc('andarWin', '/game/'), '/game/videos/andar-wins.mp4')
  assert.equal(dealerVideoSrc('baharWin', '/'), '/videos/bahar-wins.mp4')
  assert.equal(dealerAudioSrc('welcome', '/'), '/audio/welcome.mp3')
  assert.equal(dealerAudioSrc('idle', '/'), null)
  assert.equal(dealerAudioSrc('andarWin', '/game/'), '/game/audio/andar-wins.mp3')
  assert.equal(dealerAudioSrc('baharWin', '/game'), '/game/audio/bahar-wins.mp3')
})
