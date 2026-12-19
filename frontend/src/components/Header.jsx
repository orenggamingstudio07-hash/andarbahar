import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Clock, House, Info, Music, Volume2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CHARACTERS, initialCharacter, rememberCharacter } from '../game/characters.js'
import { RANKS, SUITS, cardName, isRedSuit } from '../game/deck.js'
import MiddleCardStage from './MiddleCardStage.jsx'
import { tableSearch } from '../game/launch.js'
import { desktopVisibleCards, mobileVisibleCards } from '../game/tableRound.js'
import plaque from '../assets/Ornate Gold Plaque Frame.webp'
import spinSound from '../assets/card-spin.wav'
import Card from './Card.jsx'
import DealerVideo from './DealerVideo.jsx'

function MenuIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
    </svg>
  )
}

const REEL_LENGTH = 22
const SPIN_SOUND_MS = 2600

function reelCards(card, roundId) {
  let seed = 2166136261
  const key = String(roundId ?? '')
  for (let i = 0; i < key.length; i += 1) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619)
  const next = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed
  }
  const cards = []
  for (let i = 0; i < REEL_LENGTH - 1; i += 1) {
    cards.push({
      id: `${roundId}-reel-${i}`,
      rank: RANKS[next() % RANKS.length],
      suit: SUITS[next() % SUITS.length],
    })
  }
  cards.push({ id: `${roundId}-reel-land`, rank: card.rank, suit: card.suit })
  return cards
}

function MiddleReel({ card, roundId, phase, spinMs, sfxOn = true }) {
  const reduce = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)[0]
  const [webglFailed, setWebglFailed] = useState(false)
  const spinFor = useRef({ roundId: null, ms: 0 })
  if (spinFor.current.roundId !== roundId) {
    spinFor.current = {
      roundId,
      ms: spinMs >= 900 ? Math.min(2600, Math.max(700, spinMs - 280)) : 0,
    }
  }
  const spinning = phase === 'preview' && spinFor.current.ms > 0 && !reduce
  const cards = useMemo(() => reelCards(card, roundId), [card, roundId])

  useEffect(() => {
    if (!spinning || !sfxOn) return undefined
    const audio = new Audio(spinSound)
    const ms = spinFor.current.ms
    let alive = true
    audio.volume = 0.72
    audio.preservesPitch = false
    audio.webkitPreservesPitch = false
    audio.playbackRate = SPIN_SOUND_MS / ms
    const start = () => window.dispatchEvent(new Event('andar-bahar-spin-start'))
    const finish = () => window.dispatchEvent(new Event('andar-bahar-spin-end'))
    const tryPlay = () => {
      if (!alive || (audio.currentTime > 0 && !audio.paused)) return
      audio.play().then(() => {
        if (!alive) {
          audio.pause()
          return
        }
        window.removeEventListener('pointerdown', retry)
        start()
      }).catch(() => {})
    }
    const retry = () => tryPlay()
    tryPlay()
    window.addEventListener('pointerdown', retry)
    audio.addEventListener('ended', finish)
    return () => {
      alive = false
      window.removeEventListener('pointerdown', retry)
      audio.removeEventListener('ended', finish)
      audio.pause()
      finish()
    }
  }, [roundId, spinning, sfxOn])

  const label = spinning
    ? 'Shuffling the middle card'
    : cardName(card.rank, card.suit, isRedSuit(card.suit) ? 'red' : 'black')

  if (webglFailed) {
    if (!spinning) return <Card rank={card.rank} suit={card.suit} className="in-window" />
    return (
      <div className="middle-reel" aria-hidden="true">
        <div
          className="middle-reel-strip"
          style={{ '--reel-count': cards.length, '--reel-ms': `${spinFor.current.ms}ms` }}
        >
          {cards.map((item) => (
            <Card key={item.id} rank={item.rank} suit={item.suit} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <MiddleCardStage
      cards={spinning ? cards : [{ id: `${roundId}-shown`, rank: card.rank, suit: card.suit }]}
      spinning={spinning}
      durationMs={spinFor.current.ms}
      label={label}
      onFail={() => setWebglFailed(true)}
    />
  )
}

const DESKTOP_MEDIA_QUERY = '(min-width: 900px) and (min-aspect-ratio: 11 / 10)'

function DealSide({ side, cards, matched }) {
  const anchorRef = useRef(null)
  const measureRef = useRef(() => {})
  const [visibleLimit, setVisibleLimit] = useState(3)

  useEffect(() => {
    const anchor = anchorRef.current
    const playfield = anchor?.parentElement
    if (!anchor || !playfield || typeof window.matchMedia !== 'function') return undefined

    const media = window.matchMedia(DESKTOP_MEDIA_QUERY)

    const update = () => {
      const style = window.getComputedStyle(playfield)
      if (media.matches) {
        const height = playfield.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
        const next = desktopVisibleCards(anchor.clientWidth, height)
        setVisibleLimit((current) => (current === next ? current : next))
        return
      }
      const width = playfield.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      const next = mobileVisibleCards(anchor.clientHeight, anchor.clientWidth, width)
      setVisibleLimit((current) => (current === next ? current : next))
    }

    measureRef.current = update

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null

    observer?.observe(anchor)
    observer?.observe(playfield)
    media.addEventListener('change', update)
    window.addEventListener('resize', update)
    window.visualViewport?.addEventListener('resize', update)
    const raf = requestAnimationFrame(update)

    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      media.removeEventListener('change', update)
      window.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('resize', update)
      measureRef.current = () => {}
    }
  }, [])

  useEffect(() => {
    const raf = requestAnimationFrame(() => measureRef.current())
    return () => cancelAnimationFrame(raf)
  }, [cards.length])

  const shift = Math.max(0, cards.length - visibleLimit)
  const last = cards.length - 1
  const arriving = last >= 0 ? cards[last] : null

  return (
    <div
      ref={anchorRef}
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
  phase = 'betting',
  spinMs = 0,
  andar = [],
  bahar = [],
  matchedSide = null,
  onExit,
  notice = null,
  musicOn = true,
  onToggleMusic,
  sfxOn = true,
  onToggleSfx,
  round = null,
  getServerNow,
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
    <header className={`game-header${menuOpen ? ' menu-open' : ''}`}>
      {menuOpen ? <div className="menu-backdrop" /> : null}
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
            {menuOpen ? <X aria-hidden="true" /> : <MenuIcon />}
          </button>
          {menuOpen ? (
            <div id={menuId} className="table-menu" role="menu">
              <Link role="menuitem" to={`/rules${tableSearch()}`} onClick={() => setMenuOpen(false)}>
                <span className="menu-glyph"><Info aria-hidden="true" /></span>
                <span className="menu-label">Rules</span>
              </Link>
              <Link role="menuitem" to={`/history${tableSearch()}`} onClick={() => setMenuOpen(false)}>
                <span className="menu-glyph"><Clock aria-hidden="true" /></span>
                <span className="menu-label">History</span>
              </Link>
              <button type="button" role="menuitem" onClick={() => onToggleSfx?.()} aria-pressed={sfxOn}>
                <span className={`menu-glyph${sfxOn ? '' : ' is-off'}`}><Volume2 aria-hidden="true" /></span>
                <span className="menu-label">SFX</span>
              </button>
              <button type="button" role="menuitem" onClick={() => onToggleMusic?.()} aria-pressed={musicOn}>
                <span className={`menu-glyph${musicOn ? '' : ' is-off'}`}><Music aria-hidden="true" /></span>
                <span className="menu-label">Music</span>
              </button>
              <button type="button" role="menuitem" onClick={onExit}>
                <span className="menu-glyph"><House aria-hidden="true" /></span>
                <span className="menu-label">Home</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <DealerVideo
        round={round}
        getServerNow={getServerNow}
      />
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
          <MiddleReel card={windowCard} roundId={roundId} phase={phase} spinMs={spinMs} sfxOn={sfxOn} />
        ) : null}
      </div>
      <DealSide side="bahar" cards={bahar} matched={matchedSide === 'BAHAR'} />
      </div>
    </header>
  )
}
