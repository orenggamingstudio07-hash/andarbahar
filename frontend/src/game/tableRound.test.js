import assert from 'node:assert/strict'
import test from 'node:test'
import { bettingSeconds, cardsShown, phaseFor } from './tableRound.js'

const round = {
  status: 'BEFORE_START',
  bettingOpensAt: '2026-12-10T10:00:03.000Z',
  bettingClosesAt: '2026-12-10T10:00:28.000Z',
}

const dealt = {
  ...round,
  status: 'FINISHED',
  andar: [{ rank: '2', suit: 'spades' }, { rank: 'A', suit: 'hearts' }],
  bahar: [{ rank: 'K', suit: 'clubs' }],
  dealtAt: '2026-12-10T10:00:28.000Z',
  animationEndsAt: '2026-12-10T10:00:31.600Z',
  resultEndsAt: '2026-12-10T10:00:36.600Z',
  nextRoundAt: '2026-12-10T10:00:41.600Z',
}

test('every player follows the same round clock', () => {
  const open = Date.parse(round.bettingOpensAt)
  const close = Date.parse(round.bettingClosesAt)

  assert.equal(phaseFor(round, open - 1), 'preview')
  assert.equal(phaseFor(round, open), 'betting')
  assert.equal(bettingSeconds(round, close - 1500), 2)
  assert.equal(phaseFor(round, close), 'dealing')
  assert.equal(phaseFor(dealt, Date.parse(dealt.dealtAt) + 1200), 'dealing')
  assert.equal(cardsShown(dealt, Date.parse(dealt.dealtAt) + 1200), 1)
  assert.equal(cardsShown(dealt, Date.parse(dealt.dealtAt) + 2400), 2)
  assert.equal(phaseFor(dealt, Date.parse(dealt.animationEndsAt)), 'result')
  assert.equal(cardsShown(dealt, Date.parse(dealt.animationEndsAt)), 3)
  assert.equal(phaseFor(dealt, Date.parse(dealt.resultEndsAt)), 'clear')
})
