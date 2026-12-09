import { useState } from 'react'
import './BetBoard.css'

const EARLY_BETS = [
  { id: 'first-andar', name: '1st ANDAR', odds: '1:15.5', tone: 'andar' },
  { id: 'first-3', name: 'FIRST 3', odds: '', tone: 'mid' },
  { id: 'first-bahar', name: '1st BAHAR', odds: '1:15', tone: 'bahar' },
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

const RANGE_BETS = [
  { id: '1-5', name: '1 - 5 Cards', odds: '1:2.4' },
  { id: '6-10', name: '6 - 10 Cards', odds: '1:3.25' },
  { id: '11-15', name: '11 - 15 Cards', odds: '1:4.4' },
  { id: '16-20', name: '16 - 20 Cards', odds: '1:6.2' },
  { id: '21-25', name: '21 - 25 Cards', odds: '1:9' },
  { id: '26-30', name: '26 - 30 Cards', odds: '1:13.9' },
  { id: '31-35', name: '31 - 35 Cards', odds: '1:23.5' },
  { id: '36-40', name: '36 - 40 Cards', odds: '1:47' },
  { id: '41-plus', name: '41 or more', odds: '1:114' },
]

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

export default function BetBoard({ cardCount = 0, open = true, onPlaceStake, onClearStake }) {
  const [selected, setSelected] = useState(null)
  const [coin, setCoin] = useState(10)

  const choose = (id) => {
    if (!open) return
    if (selected === id) {
      onClearStake?.()
      setSelected(null)
      return
    }
    if (onPlaceStake && !onPlaceStake(coin)) return
    setSelected(id)
  }

  const pickCoin = (value) => {
    if (!open) return
    setCoin(value)
  }

  return (
    <section className={`bet-board${open ? '' : ' is-closed'}`} aria-label="Place a bet">
      <div className="featured">
        <div className="main-row">
          <button
            type="button"
            className="main-spot andar"
            aria-pressed={selected === 'andar'}
            disabled={!open}
            onClick={() => choose('andar')}
          >
            ANDAR
          </button>
          <button
            type="button"
            className="main-spot bahar"
            aria-pressed={selected === 'bahar'}
            disabled={!open}
            onClick={() => choose('bahar')}
          >
            BAHAR
          </button>
        </div>
        <CountBadge count={cardCount} />
        <div className="early-row">
          {EARLY_BETS.map((bet) => (
            <button
              key={bet.id}
              type="button"
              className={`early-spot ${bet.tone}`}
              aria-pressed={selected === bet.id}
              disabled={!open}
              onClick={() => choose(bet.id)}
            >
              <span className="spot-name">{bet.name}</span>
              {bet.odds ? <span className="spot-odds">{bet.odds}</span> : null}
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
      <div className="range-grid">
        {RANGE_BETS.map((bet) => (
          <button
            key={bet.id}
            type="button"
            className="range-spot"
            aria-pressed={selected === bet.id}
            disabled={!open}
            onClick={() => choose(bet.id)}
          >
            <span className="spot-name">{bet.name}</span>
            <span className="spot-odds">{bet.odds}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
