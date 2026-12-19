import assert from 'node:assert/strict'
import test from 'node:test'
import { bettingSeconds, cardsShown, desktopVisibleCards, mobileVisibleCards, phaseFor } from './tableRound.js'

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

test('desktop visible card count adapts to available slot width and height', () => {
  // 420px wide slot, 170px playfield inner height -> cardH=88.06, cardW=62.9, step=22 -> 1 + floor(337.1/22) = 16
  assert.equal(desktopVisibleCards(420, 170), 16)
  // Wider desktop slot fits more cards before shifting
  assert.ok(desktopVisibleCards(520, 170) > desktopVisibleCards(420, 170))
  // Narrower laptop slot shifts sooner
  assert.equal(desktopVisibleCards(220, 114), 7)
  // Fallback when dimensions are missing
  assert.equal(desktopVisibleCards(0, 170), 3)
  assert.equal(desktopVisibleCards(100, 200), 1)
})

test('mobile visible card count adapts to available slot height and playfield width', () => {
  // Tall phone slot: playfieldWidth=375, sideWidth=78.75, sideHeight=180
  // inset=1.3125, cardW=76.125, cardH=106.575, step=11.625 -> 1 + floor(71.425/11.625) = 7
  assert.equal(mobileVisibleCards(180, 78.75, 375), 7)
  // Shorter phone slot fits fewer cards before shifting
  assert.equal(mobileVisibleCards(140, 78.75, 375), 3)
  // Very compact slot still shows at least 1 card
  assert.equal(mobileVisibleCards(100, 78.75, 375), 1)
  // Fallback when dimensions are missing
  assert.equal(mobileVisibleCards(0, 78.75, 375), 3)
})
