import { useEffect, useState } from 'react'
import hand from '../assets/woman-hand.webp'
import Card from './Card.jsx'
import { DECK } from '../game/deck.js'

const leftCard = DECK.find((card) => card.rank === 'K' && card.suit === 'spades')
const rightCard = DECK.find((card) => card.rank === 'A' && card.suit === 'diamonds')

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export default function DealHand() {
  const reduce = prefersReducedMotion()
  const [pose, setPose] = useState('home')
  const [carry, setCarry] = useState(null)
  const [mirror, setMirror] = useState(false)
  const [instant, setInstant] = useState(true)
  const [showHand, setShowHand] = useState(!reduce)
  const [placed, setPlaced] = useState({ left: reduce, right: reduce })

  useEffect(() => {
    if (reduce) return undefined

    const timers = []
    const at = (ms, fn) => timers.push(setTimeout(fn, ms))

    setCarry('left')
    at(80, () => setInstant(false))
    at(160, () => setPose('left'))
    at(1600, () => {
      setPlaced((current) => ({ ...current, left: true }))
      setCarry(null)
      setPose('home')
    })
    at(2800, () => {
      setMirror(true)
      setCarry('right')
    })
    at(2950, () => setPose('right'))
    at(4400, () => {
      setPlaced({ left: true, right: true })
      setCarry(null)
      setPose('home')
    })
    at(5600, () => setShowHand(false))

    return () => timers.forEach(clearTimeout)
  }, [reduce])

  const carried = carry === 'left' ? leftCard : carry === 'right' ? rightCard : null

  return (
    <div className="deal-layer">
      {placed.left && <Card rank={leftCard.rank} suit={leftCard.suit} className="flank flank-left" />}
      {placed.right && <Card rank={rightCard.rank} suit={rightCard.suit} className="flank flank-right" />}
      {showHand && (
        <div className={`dealer${mirror ? ' mirror' : ''}${instant ? ' instant' : ''}`} data-pose={pose}>
          {carried && <Card rank={carried.rank} suit={carried.suit} />}
          <img src={hand} alt="" className="hand-photo" />
        </div>
      )}
    </div>
  )
}
