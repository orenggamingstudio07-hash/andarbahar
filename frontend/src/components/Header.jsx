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
      className="size-6"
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
      className="size-6"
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
    <div className={`deal-anchor ${side}`} aria-label={side === 'andar' ? 'Andar cards' : 'Bahar cards'}>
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
}) {
  return (
    <header className="game-header absolute inset-x-0 top-0 z-10 flex items-start justify-between px-3 pt-3 text-white">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Profile"
          className="flex size-11 items-center justify-center rounded-full border border-white/70 bg-black/25"
        >
          <ProfileIcon />
        </button>
        <div className="flex flex-col leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          <span className="text-sm font-semibold">{name}</span>
          <span className="text-xs font-medium text-white/90">{balance}</span>
        </div>
      </div>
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
      <button
        type="button"
        aria-label="Menu"
        className="flex size-11 items-center justify-center rounded-full bg-black/25"
      >
        <MenuIcon />
      </button>
    </header>
  )
}
