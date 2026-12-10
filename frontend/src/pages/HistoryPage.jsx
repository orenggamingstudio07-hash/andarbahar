import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { currentPlayerToken, fetchRoundHistory, formatInr } from '../api/guestSession.js'
import CopyRoundId from '../components/CopyRoundId.jsx'
import { tableSearch } from '../game/launch.js'
import mandala from '../assets/Ornate Crimson Damask Mandala.webp'
import './RulesPage.css'
import './HistoryPage.css'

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
            {rows == null ? <p>Loading history.</p> : null}
            {error ? <p>{error}</p> : null}
            {rows?.length === 0 && !error ? <p>You have not placed a bet yet.</p> : null}
            {rows?.length ? (
              <div className="rules-table-wrap history-table-wrap">
                <table className="history-table">
                  <caption>Your bets, newest first</caption>
                  <thead>
                    <tr>
                      <th scope="col">Round</th>
                      <th scope="col">Bet</th>
                      <th scope="col">Won</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.roundId}>
                        <th scope="row"><CopyRoundId roundId={row.roundId} /></th>
                        <td>{formatInr(row.stake)}</td>
                        <td>{formatInr(row.won)}</td>
                        <td>
                          <span className={`history-status ${row.status === 'WIN' ? 'win' : 'loss'}`}>
                            {row.status === 'WIN' ? 'Win' : 'Lost'}
                          </span>
                        </td>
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
