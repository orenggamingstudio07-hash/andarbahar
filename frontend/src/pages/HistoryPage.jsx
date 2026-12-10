import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { currentPlayerToken, fetchRoundHistory } from '../api/guestSession.js'
import { tableSearch } from '../game/launch.js'
import mandala from '../assets/Ornate Crimson Damask Mandala.webp'
import './RulesPage.css'
import './HistoryPage.css'

function cardName(rank, suit) {
  if (!rank || !suit) return ''
  return `${rank} of ${suit.charAt(0).toUpperCase()}${suit.slice(1)}`
}

export default function HistoryPage() {
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const token = currentPlayerToken()
    if (!token) {
      setRows([])
      setError('Open the table first.')
      return undefined
    }
    let cancelled = false
    fetchRoundHistory(token)
      .then((list) => {
        if (!cancelled) setRows(Array.isArray(list) ? list : [])
      })
      .catch((err) => {
        if (cancelled) return
        setRows([])
        setError(err.message || 'History was not loaded')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="rules-page">
      <div className="page-column rules-column">
        <img src={mandala} alt="" className="rules-art" />
        <div className="rules-sheet text-xs">
          <header className="rules-top">
            <div>
              <p className="rules-kicker">Andar Bahar</p>
              <h1>History</h1>
            </div>
            <Link to={`/${tableSearch()}`} className="rules-back" aria-label="Back to the table">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </header>

          <section>
            <h2>Recent rounds</h2>
            {rows == null ? <p>Loading history.</p> : null}
            {error ? <p>{error}</p> : null}
            {rows?.length === 0 && !error ? <p>No rounds have finished yet.</p> : null}
            {rows?.length ? (
              <div className="rules-table-wrap">
                <table>
                  <caption>Finished rounds, newest first</caption>
                  <thead>
                    <tr>
                      <th scope="col">Round</th>
                      <th scope="col">Winner</th>
                      <th scope="col">Middle card</th>
                      <th scope="col">Cards</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.roundId}>
                        <th scope="row">{row.roundId}</th>
                        <td>
                          <span className={`history-winner ${row.winner === 'BAHAR' ? 'bahar' : 'andar'}`}>
                            {row.winner === 'BAHAR' ? 'Bahar' : 'Andar'}
                          </span>
                        </td>
                        <td>{cardName(row.rank, row.suit)}</td>
                        <td>{row.cards}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  )
}
