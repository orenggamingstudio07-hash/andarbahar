import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import plaque from '../assets/Ornate Gold Plaque Frame.webp'
import Card from './Card.jsx'

function ProfileIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.5"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
      />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth="1.5"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z"
      />
    </svg>
  )
}

function DealSide({ side, cards, matched }) {
  const shift = Math.max(0, cards.length - 3)
  const last = cards.length - 1
  const arriving = last >= 0 ? cards[last] : null

  return (
    <div
      className={`deal-anchor ${side}${matched ? ' is-winner' : ''}`}
      aria-label={side === 'andar' ? 'Andar cards' : 'Bahar cards'}
    >
      <div className="deal-side">
        <div className="deal-stack" style={{ '--shift': shift }}>
          {cards.map((card, index) => (
            <div
              key={`${card.rank}-${card.suit}`}
              className="dealt-slot"
              style={{ '--i': index }}
              aria-hidden={index === last ? true : undefined}
            >
              <Card
                rank={card.rank}
                suit={card.suit}
                className={index === last ? 'dealt is-settling' : 'dealt'}
              />
            </div>
          ))}
        </div>
      </div>
      {arriving ? (
        <div
          key={`${arriving.rank}-${arriving.suit}`}
          className="dealt-flight"
          style={{ '--i': last, '--shift': shift }}
        >
          <Card
            rank={arriving.rank}
            suit={arriving.suit}
            className={matched ? 'dealt is-match' : 'dealt'}
          />
        </div>
      ) : null}
    </div>
  )
}

export default function Header({
  name = 'Player',
  balance = '₹ 0.00',
  roundId = null,
  secondsLeft = null,
  windowCard = null,
  andar = [],
  bahar = [],
  matchedSide = null,
  closeUrl = null,
  onExit,
  notice = null,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!menuOpen) return undefined
    const close = () => setMenuOpen(false)
    const onKey = (event) => {
      if (event.key === 'Escape') close()
    }
    const onPointer = (event) => {
      if (!menuRef.current?.contains(event.target)) close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [menuOpen])

  return (
    <header className="game-header">
      <div className="player-bar">
        <div className="player-id">
          <button type="button" aria-label="Profile" className="icon-btn profile">
            <ProfileIcon />
          </button>
          <div className="player-copy">
            <span className="player-name">{name}</span>
            <span className="player-balance">{balance}</span>
            {notice ? <span className="player-notice">{notice}</span> : null}
          </div>
        </div>
        <div className="menu-wrap" ref={menuRef}>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Menu'}
            aria-expanded={menuOpen}
            aria-controls={menuId}
            className="icon-btn"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MenuIcon />
          </button>
          {menuOpen ? (
            <div id={menuId} className="table-menu" role="menu">
              <Link role="menuitem" to="/rules" onClick={() => setMenuOpen(false)}>
                Rules
              </Link>
              {closeUrl ? (
                <button type="button" role="menuitem" onClick={onExit}>
                  Exit
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="playfield">
      <DealSide side="andar" cards={andar} matched={matchedSide === 'ANDAR'} />
      <div className="window-frame">
        {roundId || secondsLeft != null ? (
          <div className="round-row">
            {roundId ? <p className="round-id">Round {roundId}</p> : null}
            {secondsLeft != null ? (
              <p className="bet-timer" aria-live="polite" aria-label={`Betting closes in ${secondsLeft} seconds`}>
                {secondsLeft}
              </p>
            ) : null}
          </div>
        ) : null}
        <img src={plaque} alt="" className="relative z-10 block h-auto w-full" />
        {windowCard ? (
          <Card rank={windowCard.rank} suit={windowCard.suit} className="in-window" />
        ) : null}
      </div>
      <DealSide side="bahar" cards={bahar} matched={matchedSide === 'BAHAR'} />
      </div>
    </header>
  )
}
