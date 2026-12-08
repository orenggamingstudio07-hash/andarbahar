import blackJoker from '../assets/black-joker.webp'
import blackKing from '../assets/black-king.webp'
import blackQueen from '../assets/black-queen.webp'
import redJoker from '../assets/red-joker.webp'
import redKing from '../assets/red-king.webp'
import redQueen from '../assets/red-queen.webp'
import { cardName, isRedSuit } from '../game/deck.js'
import './Card.css'

const FACE_RANKS = new Set(['J', 'Q', 'K'])

function Suit({ suit }) {
  if (suit === 'hearts') {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path
          fill="currentColor"
          d="M50 88
             L12 49
             C-8 27 15 2 36 16
             C43 20 48 27 50 32
             C52 27 57 20 64 16
             C85 2 108 27 88 49
             Z"
        />
      </svg>
    )
  }

  if (suit === 'diamonds') {
    return (
      <svg viewBox="0 0 100 120" aria-hidden="true">
        <path fill="currentColor" d="M50 5 L95 60 L50 115 L5 60 Z" />
      </svg>
    )
  }

  if (suit === 'clubs') {
    return (
      <svg viewBox="0 0 100 120" aria-hidden="true">
        <path
          fill="currentColor"
          d="M50 8
             C35 8 25 21 25 36
             C25 42 27 47 30 51
             C24 46 18 44 13 47
             C2 53 2 69 12 78
             C22 87 36 82 44 72
             C43 88 38 103 28 113
             H72
             C62 103 57 88 56 72
             C64 82 78 87 88 78
             C98 69 98 53 87 47
             C82 44 76 46 70 51
             C73 47 75 42 75 36
             C75 21 65 8 50 8Z"
        />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 100 120" aria-hidden="true">
      <path
        fill="currentColor"
        d="M50 5
           C42 20 8 43 8 68
           C8 88 27 99 43 88
           C42 99 37 108 30 113
           H70
           C63 108 58 99 57 88
           C73 99 92 88 92 68
           C92 43 58 20 50 5Z"
      />
    </svg>
  )
}

function Index({ rank, suit, corner }) {
  return (
    <div className={corner === 'br' ? 'index corner-br' : 'index'}>
      <span className="index-rank">{rank === 'Joker' ? 'Joker' : rank}</span>
      {suit && (
        <span className="index-suit">
          <Suit suit={suit} />
        </span>
      )}
    </div>
  )
}

function Court({ rank, suit }) {
  const color = isRedSuit(suit) ? '#d0122d' : '#1a1a1a'
  const gold = '#e0b43a'

  return (
    <div className="court" aria-hidden="true">
      <svg viewBox="0 0 100 140">
        <rect x="2" y="2" width="96" height="136" rx="6" fill="#fbf6ea" stroke={color} strokeWidth="2.5" />
        <Half rank={rank} color={color} gold={gold} />
        <g transform="rotate(180 50 70)">
          <Half rank={rank} color={color} gold={gold} />
        </g>
      </svg>
    </div>
  )
}

function Half({ rank, color, gold }) {
  return (
    <g>
      {rank === 'J' ? (
        <path d="M28 16h36l6 10H22z" fill={color} />
      ) : (
        <path
          d="M36 20 46 6l6 10L58 4l6 12 10-8-2 16H34z"
          fill={gold}
          stroke={color}
          strokeWidth="1.2"
        />
      )}
      <path d="M34 24c8-8 24-8 32 0" fill="none" stroke={color} strokeWidth="2" />
      <circle cx="50" cy="36" r="11" fill="#f6d3b0" stroke={color} strokeWidth="1.4" />
      <circle cx="46" cy="35" r="1.1" fill={color} />
      <circle cx="54" cy="35" r="1.1" fill={color} />
      <path d="M46 39q4 3 8 0" fill="none" stroke={color} strokeWidth="1" />
      {rank === 'K' && <path d="M44 40c2 6 10 6 12 0" fill="none" stroke={color} strokeWidth="1.2" />}
      <path d="M30 50c8-6 32-6 40 0l6 18H24z" fill={color} />
      {rank === 'Q' && <circle cx="50" cy="56" r="2.4" fill={gold} stroke={color} strokeWidth="0.6" />}
      {rank === 'K' && (
        <path d="M74 28l10 36" stroke={gold} strokeWidth="2.4" strokeLinecap="round" />
      )}
      <path d="M24 68h52" stroke={gold} strokeWidth="1.5" />
    </g>
  )
}

export default function Card({
  rank,
  suit,
  color,
  faceDown = false,
  width,
  className = '',
}) {
  const style = width ? { '--card-width': typeof width === 'number' ? `${width}px` : width } : undefined
  const classes = `playing-card${faceDown ? ' face-down' : ''}${className ? ` ${className}` : ''}`

  if (faceDown) {
    return (
      <div className={classes} style={style} role="img" aria-label="Face-down card">
        <div className="back-frame" />
      </div>
    )
  }

  const red = suit ? isRedSuit(suit) : color === 'red'
  const label = cardName(rank, suit, red ? 'red' : 'black')
  const face = FACE_RANKS.has(rank)
  const faceArt =
    rank === 'Q'
      ? red
        ? redQueen
        : blackQueen
      : rank === 'K'
        ? red
          ? redKing
          : blackKing
        : rank === 'J' || rank === 'Joker'
          ? red
            ? redJoker
            : blackJoker
          : null

  return (
    <div
      className={classes}
      style={style}
      data-rank={rank}
      data-red={red ? 'true' : 'false'}
      data-suit={suit}
      role="img"
      aria-label={label}
    >
      <div className="face">
        <Index rank={rank} suit={suit} />
        {faceArt ? (
          <img src={faceArt} alt="" className="face-art" />
        ) : face ? (
          <Court rank={rank} suit={suit} />
        ) : (
          <div className="ace-pip">
            <Suit suit={suit} />
          </div>
        )}
        <Index rank={rank} suit={suit} corner="br" />
      </div>
    </div>
  )
}
