import { useEffect, useId, useRef, useState } from 'react'
import { EllipsisVertical, History, LogOut, ScrollText, Volume2, VolumeX, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CHARACTERS, initialCharacter, rememberCharacter } from '../game/characters.js'
import { tableSearch } from '../game/launch.js'
import plaque from '../assets/Ornate Gold Plaque Frame.webp'
import Card from './Card.jsx'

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
  musicOn = true,
  onToggleMusic,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [charactersOpen, setCharactersOpen] = useState(false)
  const [characterId, setCharacterId] = useState(initialCharacter)
  const menuRef = useRef(null)
  const profileRef = useRef(null)
  const menuId = useId()
  const characterMenuId = useId()
  const character = CHARACTERS.find((item) => item.id === characterId) ?? CHARACTERS[0]

  useEffect(() => {
    if (!menuOpen && !charactersOpen) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      setCharactersOpen(false)
    }
    const onPointer = (event) => {
      if (menuOpen && !menuRef.current?.contains(event.target)) setMenuOpen(false)
      if (charactersOpen && !profileRef.current?.contains(event.target)) setCharactersOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [menuOpen, charactersOpen])

  return (
    <header className="game-header">
      <div className="player-bar">
        <div className="player-id">
          <div className="profile-wrap" ref={profileRef}>
            <button
              type="button"
              aria-label={`${character.name}. Choose a character`}
              aria-expanded={charactersOpen}
              aria-controls={characterMenuId}
              className="icon-btn profile"
              onClick={() => {
                setCharactersOpen((open) => !open)
                setMenuOpen(false)
              }}
            >
              <img src={character.src} alt="" />
            </button>
            {charactersOpen ? (
              <div id={characterMenuId} className="character-menu" role="group" aria-label="Characters">
                {CHARACTERS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.name}
                    aria-pressed={item.id === character.id}
                    onClick={() => {
                      setCharacterId(item.id)
                      rememberCharacter(item.id)
                      setCharactersOpen(false)
                    }}
                  >
                    <img src={item.src} alt="" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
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
            onClick={() => {
              setMenuOpen((open) => !open)
              setCharactersOpen(false)
            }}
          >
            {menuOpen ? <X aria-hidden="true" /> : <EllipsisVertical aria-hidden="true" />}
          </button>
          {menuOpen ? (
            <div id={menuId} className="table-menu text-xs" role="menu">
              <Link role="menuitem" to={`/history${tableSearch()}`} onClick={() => setMenuOpen(false)}>
                <History aria-hidden="true" />
                History
              </Link>
              <Link role="menuitem" to={`/rules${tableSearch()}`} onClick={() => setMenuOpen(false)}>
                <ScrollText aria-hidden="true" />
                Rules
              </Link>
              <button type="button" role="menuitem" onClick={() => { onToggleMusic?.(); setMenuOpen(false) }}>
                {musicOn ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                {musicOn ? 'Music off' : 'Music on'}
              </button>
              {closeUrl ? (
                <button type="button" role="menuitem" onClick={onExit}>
                  <LogOut aria-hidden="true" />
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
