import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import Card from '../components/Card.jsx'
import { DECK, SUITS, SUIT_NAME } from '../game/deck.js'

export default function CardPage() {
  return (
    <main className="flex min-h-dvh justify-center overflow-auto bg-[#0d2f70] text-white">
      <div className="page-column px-4 py-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Cards</h1>
        <Link to="/" className="inline-flex items-center gap-1 text-sm underline underline-offset-4">
          <ArrowLeft aria-hidden="true" size={16} />
          Home
        </Link>
      </div>
      <div className="mt-6 flex flex-col gap-8">
        {SUITS.map((suit) => (
          <section key={suit}>
            <h2 className="mb-3 text-lg font-medium">{SUIT_NAME[suit]}</h2>
            <div className="flex flex-wrap gap-3">
              {DECK.filter((card) => card.suit === suit).map((card) => (
                <Card key={card.id} rank={card.rank} suit={card.suit} width={88} />
              ))}
            </div>
          </section>
        ))}
      </div>
      </div>
    </main>
  )
}
