import './BetNotice.css'

export default function BetNotice({ message }) {
  if (!message) return null
  return (
    <div className="bet-notice" role="status" aria-live="polite">
      <p>{message}</p>
    </div>
  )
}
