import { RotateCcw } from 'lucide-react'
import { useState } from 'react'
import clickSound from '../assets/bet-click.wav'
import { CARD_RANGES, boardOdds, formatOdds } from '../game/rules.js'
import './BetBoard.css'

let betClick

function playBetClick() {
  if (sessionStorage.getItem('andar-bahar-sfx') === 'off') return
  if (!betClick) {
    betClick = new Audio(clickSound)
    betClick.volume = 0.7
  }
  betClick.currentTime = 0
  const playing = betClick.play()
  if (playing) playing.catch(() => {})
}

const EARLY_BETS = [
  { id: 'first-andar', name: '1st ANDAR', tone: 'andar' },
  { id: 'first-3', name: 'FIRST 3', tone: 'mid' },
  { id: 'first-bahar', name: '1st BAHAR', tone: 'bahar' },
]

const COINS = [
  { value: 10, tone: 'c10' },
  { value: 20, tone: 'c20' },
  { value: 50, tone: 'c50' },
  { value: 100, tone: 'c100' },
  { value: 200, tone: 'c200' },
  { value: 500, tone: 'c500' },
  { value: 1000, tone: 'c1000' },
]

const RANGE_BETS = CARD_RANGES.map((range) => ({
  id: range.id,
  name: range.name,
  odds: formatOdds(range.odds),
}))

function CountBadge({ count }) {
  return (
    <div className="count-badge" aria-label={`${count} cards`}>
      <svg className="count-shape" viewBox="0 0 100 112" aria-hidden="true">
        <defs>
          <linearGradient id="badge-gold" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff1b8" />
            <stop offset="50%" stopColor="#e2b44a" />
            <stop offset="100%" stopColor="#a87420" />
          </linearGradient>
          <linearGradient id="badge-green" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4eaf4a" />
            <stop offset="55%" stopColor="#1d7a30" />
            <stop offset="100%" stopColor="#0d5520" />
          </linearGradient>
        </defs>
        <path
          d="M50 5 C70 5 88 16 94 36 C98 54 86 74 68 86 C58 94 52 101 50 106 C48 101 42 94 32 86 C14 74 2 54 6 36 C12 16 30 5 50 5 Z"
          fill="url(#badge-green)"
          stroke="url(#badge-gold)"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      </svg>
      <div className="count-copy">
        <span className="count-num">{count}</span>
        <span className="count-label">Cards</span>
      </div>
    </div>
  )
}

function StakeChip({ amount }) {
  if (!amount) return null
  return <span className="stake-chip">{amount}</span>
}

export default function BetBoard({
  cardCount = 0,
  open = true,
  stakes = {},
  odds = boardOdds('spades'),
  winning = [],
  winner = null,
  onPlaceStake,
  onResetStakes,
}) {
  const [coin, setCoin] = useState(10)

  const choose = (id) => {
    if (!open) return
    if (onPlaceStake?.(id, coin) === false) return
    playBetClick()
  }

  const pickCoin = (value) => {
    if (!open) return
    playBetClick()
    setCoin(value)
  }

  const hasStake = Object.values(stakes).some((amount) => amount > 0)

  const reset = () => {
    if (!open || !hasStake) return
    playBetClick()
    onResetStakes?.()
  }

  return (
    <section className={`bet-board${open ? '' : ' is-closed'}`} aria-label="Place a bet">
      <div className="featured">
        <div className="main-row">
          <button
            type="button"
            className={`main-spot andar${winner === 'ANDAR' || winning.includes('andar') ? ' is-winning' : ''}`}
            aria-pressed={(stakes.andar ?? 0) > 0}
            disabled={!open}
            onClick={() => choose('andar')}
          >
            <span className="spot-name">ANDAR</span>
            <span className="spot-odds">{odds.andar}</span>
            <StakeChip amount={stakes.andar ?? 0} />
          </button>
          <button
            type="button"
            className={`main-spot bahar${winner === 'BAHAR' || winning.includes('bahar') ? ' is-winning' : ''}`}
            aria-pressed={(stakes.bahar ?? 0) > 0}
            disabled={!open}
            onClick={() => choose('bahar')}
          >
            <span className="spot-name">BAHAR</span>
            <span className="spot-odds">{odds.bahar}</span>
            <StakeChip amount={stakes.bahar ?? 0} />
          </button>
        </div>
        <CountBadge count={cardCount} />
        <div className="early-row">
          {EARLY_BETS.map((bet) => (
            <button
              key={bet.id}
              type="button"
              className={`early-spot ${bet.tone}${winning.includes(bet.id) ? ' is-winning' : ''}`}
              aria-pressed={(stakes[bet.id] ?? 0) > 0}
              disabled={!open}
              onClick={() => choose(bet.id)}
            >
              <span className="spot-name">{bet.name}</span>
              {odds[bet.id] ? <span className="spot-odds">{odds[bet.id]}</span> : null}
              <StakeChip amount={stakes[bet.id] ?? 0} />
            </button>
          ))}
        </div>
      </div>

      <div className="coin-row" role="group" aria-label="Coin value">
        {COINS.map((chip) => (
          <button
            key={chip.value}
            type="button"
            className={`coin ${chip.tone}`}
            aria-pressed={coin === chip.value}
            aria-label={`${chip.value} coin`}
            disabled={!open}
            onClick={() => pickCoin(chip.value)}
          >
            <span className="coin-face">{chip.value}</span>
          </button>
        ))}
      </div>
      <button type="button" className="reset-bet" disabled={!open || !hasStake} onClick={reset}>
        <RotateCcw aria-hidden="true" />
        Reset bet
      </button>
      <div className="range-grid">
        {RANGE_BETS.map((bet) => (
          <button
            key={bet.id}
            type="button"
            className={`range-spot${winning.includes(bet.id) ? ' is-winning' : ''}`}
            aria-pressed={(stakes[bet.id] ?? 0) > 0}
            disabled={!open}
            onClick={() => choose(bet.id)}
          >
            <span className="spot-name">{bet.name}</span>
            <span className="spot-odds">{bet.odds}</span>
            <StakeChip amount={stakes[bet.id] ?? 0} />
          </button>
        ))}
      </div>
    </section>
  )
}
