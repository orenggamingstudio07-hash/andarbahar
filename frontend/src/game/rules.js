import { isRedSuit } from './deck.js'

export const CARD_RANGES = [
  { id: '1-5', name: '1 - 5 Cards', min: 1, max: 5, odds: 2.4 },
  { id: '6-10', name: '6 - 10 Cards', min: 6, max: 10, odds: 3.25 },
  { id: '11-15', name: '11 - 15 Cards', min: 11, max: 15, odds: 4.4 },
  { id: '16-20', name: '16 - 20 Cards', min: 16, max: 20, odds: 6.2 },
  { id: '21-25', name: '21 - 25 Cards', min: 21, max: 25, odds: 9 },
  { id: '26-30', name: '26 - 30 Cards', min: 26, max: 30, odds: 13.9 },
  { id: '31-35', name: '31 - 35 Cards', min: 31, max: 35, odds: 23.5 },
  { id: '36-40', name: '36 - 40 Cards', min: 36, max: 40, odds: 47 },
  { id: '41-plus', name: '41 or more', min: 41, max: Infinity, odds: 114 },
]

const RANK_VALUE = {
  A: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
  10: 10,
  J: 11,
  Q: 12,
  K: 13,
}

export function firstSide(suit) {
  return isRedSuit(suit) ? 'BAHAR' : 'ANDAR'
}

export function formatOdds(odds) {
  return `1:${Number(odds)}`
}

export function boardOdds(suit) {
  const red = isRedSuit(suit)
  return {
    andar: formatOdds(red ? 1 : 0.9),
    bahar: formatOdds(red ? 0.9 : 1),
    'first-andar': formatOdds(red ? 15.5 : 15),
    'first-bahar': formatOdds(red ? 15 : 15.5),
    'first-3': '120 / 8 / 5',
  }
}

function profitOdds(suit) {
  const red = isRedSuit(suit)
  return {
    andar: red ? 1 : 0.9,
    bahar: red ? 0.9 : 1,
    'first-andar': red ? 15.5 : 15,
    'first-bahar': red ? 15 : 15.5,
  }
}

function isStraight(cards) {
  const values = cards.map((card) => RANK_VALUE[card.rank]).sort((left, right) => left - right)
  if (new Set(values).size !== 3) return false
  if (values[2] - values[0] === 2 && values[1] - values[0] === 1) return true
  if (!values.includes(1)) return false
  const high = values.map((value) => (value === 1 ? 14 : value)).sort((left, right) => left - right)
  return high[2] - high[0] === 2 && high[1] - high[0] === 1
}

export function firstThreeOdds(middle, firstAndar, firstBahar) {
  if (!middle || !firstAndar || !firstBahar) return 0
  const cards = [middle, firstAndar, firstBahar]
  const straight = isStraight(cards)
  const flush = cards.every((card) => card.suit === middle.suit)
  if (straight && flush) return 120
  if (straight) return 8
  if (flush) return 5
  return 0
}

export function rangeForCount(cardCount) {
  return CARD_RANGES.find((range) => cardCount >= range.min && cardCount <= range.max) ?? null
}

function returnedPaise(stake, odds) {
  const stakePaise = Math.round(Number(stake) * 100)
  if (stakePaise <= 0 || odds <= 0) return 0
  const oddsHundredths = Math.round(Number(odds) * 100)
  const profitPaise = Math.round((stakePaise * oddsHundredths) / 100)
  return stakePaise + profitPaise
}

export function winningBetIds(middle, dealt) {
  if (!middle || !dealt?.winner) return []
  const ids = []
  if (dealt.winner === 'ANDAR') ids.push('andar')
  if (dealt.winner === 'BAHAR') ids.push('bahar')
  if (dealt.andar[0]?.rank === middle.rank) ids.push('first-andar')
  if (dealt.bahar[0]?.rank === middle.rank) ids.push('first-bahar')
  if (firstThreeOdds(middle, dealt.andar[0], dealt.bahar[0]) > 0) ids.push('first-3')
  const range = rangeForCount(dealt.andar.length + dealt.bahar.length)
  if (range) ids.push(range.id)
  return ids
}

export function settleStakes(stakes, middle, dealt) {
  if (!middle || !dealt?.winner) return 0
  const odds = profitOdds(middle.suit)
  let paise = 0
  const add = (id, multiplier) => {
    paise += returnedPaise(stakes?.[id] ?? 0, multiplier)
  }
  if (dealt.winner === 'ANDAR') add('andar', odds.andar)
  if (dealt.winner === 'BAHAR') add('bahar', odds.bahar)
  if (dealt.andar[0]?.rank === middle.rank) add('first-andar', odds['first-andar'])
  if (dealt.bahar[0]?.rank === middle.rank) add('first-bahar', odds['first-bahar'])
  add('first-3', firstThreeOdds(middle, dealt.andar[0], dealt.bahar[0]))
  const range = rangeForCount(dealt.andar.length + dealt.bahar.length)
  if (range) add(range.id, range.odds)
  return paise / 100
}
