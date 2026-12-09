import { formatInr } from '../api/guestSession.js'
import './WinPopup.css'

export default function WinPopup({ side, amount }) {
  if (!amount) return null
  const winner = side === 'BAHAR' ? 'Bahar' : 'Andar'

  return (
    <div className="win-popup" role="status" aria-live="polite">
      <p className="win-popup-title">{winner} wins</p>
      <p className="win-popup-amount">{formatInr(amount)}</p>
    </div>
  )
}
