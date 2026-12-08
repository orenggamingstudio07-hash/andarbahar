export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs']

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

export const SUIT_COLOR = {
  spades: '#1a1a1a',
  clubs: '#1a1a1a',
  hearts: '#d0122d',
  diamonds: '#d0122d',
}

const RANK_NAME = {
  A: 'Ace',
  J: 'Jack',
  Q: 'Queen',
  K: 'King',
}

export const SUIT_NAME = {
  spades: 'Spades',
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
}

const SUIT_CODE = {
  spades: 'S',
  hearts: 'H',
  diamonds: 'D',
  clubs: 'C',
}

export function isRedSuit(suit) {
  return suit === 'hearts' || suit === 'diamonds'
}

export function cardName(rank, suit, color) {
  if (rank === 'Joker') {
    if (suit) return `Joker of ${SUIT_NAME[suit] ?? suit}`
    return `${color === 'red' ? 'Red' : 'Black'} Joker`
  }
  const rankName = RANK_NAME[rank] ?? rank
  const suitName = SUIT_NAME[suit] ?? suit
  return `${rankName} of ${suitName}`
}

export function cardId(rank, suit) {
  return `${rank}${SUIT_CODE[suit] ?? ''}`
}

export function createDeck() {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({
      id: cardId(rank, suit),
      rank,
      suit,
    })),
  )
}

export const JOKERS = [
  { id: 'JOKER-R', rank: 'Joker', color: 'red' },
  { id: 'JOKER-B', rank: 'Joker', color: 'black' },
]

export const DECK = createDeck()
