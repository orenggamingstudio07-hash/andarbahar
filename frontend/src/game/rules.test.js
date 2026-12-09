import assert from 'node:assert/strict'
import test from 'node:test'
import { boardOdds, firstSide, firstThreeOdds, settleStakes } from './rules.js'

test('a black middle card deals Andar first and pays Andar 0.9', () => {
  assert.equal(firstSide('spades'), 'ANDAR')
  assert.equal(firstSide('clubs'), 'ANDAR')
  assert.deepEqual(boardOdds('clubs'), {
    andar: '1:0.9',
    bahar: '1:1',
    'first-andar': '1:15',
    'first-bahar': '1:15.5',
    'first-3': '120 / 8 / 5',
  })
})

test('a red middle card deals Bahar first and pays Bahar 0.9', () => {
  assert.equal(firstSide('hearts'), 'BAHAR')
  assert.equal(firstSide('diamonds'), 'BAHAR')
  assert.equal(boardOdds('hearts').andar, '1:1')
  assert.equal(boardOdds('hearts').bahar, '1:0.9')
  assert.equal(boardOdds('diamonds')['first-andar'], '1:15.5')
  assert.equal(boardOdds('diamonds')['first-bahar'], '1:15')
})

test('main and first-card bets return the stake plus the quoted profit', () => {
  const middle = { rank: '7', suit: 'spades' }
  const dealt = {
    winner: 'ANDAR',
    andar: [{ rank: '7', suit: 'hearts' }],
    bahar: [],
  }
  assert.equal(
    settleStakes({ andar: 100, bahar: 100, 'first-andar': 10, 'first-bahar': 10 }, middle, dealt),
    190 + 0 + 160 + 0,
  )
})

test('a red middle pays the other side even money', () => {
  const middle = { rank: 'K', suit: 'hearts' }
  const dealt = {
    winner: 'BAHAR',
    andar: [{ rank: '2', suit: 'clubs' }],
    bahar: [{ rank: 'K', suit: 'spades' }],
  }
  assert.equal(settleStakes({ bahar: 10, 'first-bahar': 10, '1-5': 10 }, middle, dealt), 19 + 160 + 34)
})

test('first three pays the best hand and needs both opening cards', () => {
  assert.equal(
    firstThreeOdds(
      { rank: '5', suit: 'hearts' },
      { rank: '6', suit: 'hearts' },
      { rank: '7', suit: 'hearts' },
    ),
    120,
  )
  assert.equal(
    firstThreeOdds(
      { rank: '5', suit: 'hearts' },
      { rank: '6', suit: 'clubs' },
      { rank: '7', suit: 'diamonds' },
    ),
    8,
  )
  assert.equal(
    firstThreeOdds(
      { rank: '2', suit: 'spades' },
      { rank: '9', suit: 'spades' },
      { rank: 'K', suit: 'spades' },
    ),
    5,
  )
  assert.equal(
    firstThreeOdds(
      { rank: 'Q', suit: 'clubs' },
      { rank: 'K', suit: 'diamonds' },
      { rank: 'A', suit: 'hearts' },
    ),
    8,
  )
  assert.equal(
    firstThreeOdds({ rank: 'K', suit: 'clubs' }, { rank: 'A', suit: 'hearts' }, { rank: '2', suit: 'spades' }),
    0,
  )
  assert.equal(firstThreeOdds({ rank: '7', suit: 'spades' }, { rank: '7', suit: 'hearts' }, null), 0)
})

test('the card-count bet uses the dedicated payout table', () => {
  const middle = { rank: '9', suit: 'clubs' }
  const dealt = {
    winner: 'BAHAR',
    andar: Array.from({ length: 8 }, () => ({ rank: '2', suit: 'hearts' })),
    bahar: Array.from({ length: 8 }, (_, index) => ({ rank: index === 7 ? '9' : '3', suit: 'diamonds' })),
  }
  assert.equal(settleStakes({ '16-20': 10, '11-15': 10 }, middle, dealt), 72)
})
