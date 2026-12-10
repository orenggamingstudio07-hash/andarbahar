import { Link } from 'react-router-dom'
import { tableSearch } from '../game/launch.js'
import mandala from '../assets/Ornate Crimson Damask Mandala.webp'
import { CARD_RANGES, formatOdds } from '../game/rules.js'
import './RulesPage.css'

function BackIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1024 1024"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M449.4336 895.7952c-13.1072 0-26.2144-5.0176-36.2496-14.9504L80.6912 548.2496a51.23072 51.23072 0 0 1 0-72.3968 51.23072 51.23072 0 0 1 72.3968 0l332.5952 332.5952a51.23072 51.23072 0 0 1 0 72.3968 50.9952 50.9952 0 0 1-36.2496 14.9504zM116.8384 563.2c-13.1072 0-26.2144-5.0176-36.2496-14.9504a51.23072 51.23072 0 0 1 0-72.3968l332.5952-332.5952a51.23072 51.23072 0 0 1 72.3968 0 51.23072 51.23072 0 0 1 0 72.3968L153.088 548.2496A50.9952 50.9952 0 0 1 116.8384 563.2zM907.1616 563.2H116.8384c-28.2624 0-51.2-22.9376-51.2-51.2s22.9376-51.2 51.2-51.2h790.3232c28.2624 0 51.2 22.9376 51.2 51.2s-22.9376 51.2-51.2 51.2z" />
    </svg>
  )
}

const MAIN_BETS = [
  { middle: 'Black', first: 'Andar', andar: '1:0.9', bahar: '1:1' },
  { middle: 'Red', first: 'Bahar', andar: '1:1', bahar: '1:0.9' },
]

const FIRST_CARD = [
  { middle: 'Black', andar: '1:15', bahar: '1:15.5' },
  { middle: 'Red', andar: '1:15.5', bahar: '1:15' },
]

const FIRST_THREE = [
  { hand: 'Straight flush', detail: 'Three consecutive ranks of the same suit', odds: '1:120' },
  { hand: 'Straight', detail: 'Three consecutive ranks of mixed suits', odds: '1:8' },
  { hand: 'Flush', detail: 'Three cards of the same suit', odds: '1:5' },
]

export default function RulesPage() {
  return (
    <main className="rules-page">
      <div className="page-column rules-column">
      <img src={mandala} alt="" className="rules-art" />
      <div className="rules-sheet text-xs">
        <header className="rules-top">
          <div>
            <p className="rules-kicker">Andar Bahar</p>
            <h1>Game rules</h1>
          </div>
          <Link to={`/${tableSearch()}`} className="rules-back" aria-label="Back to the table">
            <BackIcon />
          </Link>
        </header>

        <section>
          <h2>How a round works</h2>
          <ol>
            <li>One card is placed in the middle. That is the middle card.</li>
            <li>A black middle card deals Andar first. A red middle card deals Bahar first.</li>
            <li>Cards then alternate between Andar and Bahar.</li>
            <li>The side that receives the first card of the same rank as the middle card wins.</li>
          </ol>
        </section>

        <section>
          <h2>Andar and Bahar</h2>
          <p>Bet on which side matches the middle card first. The side dealt first pays 1:0.9. The other side pays 1:1.</p>
          <div className="rules-table-wrap">
            <table>
              <caption>Main bet payouts</caption>
              <thead>
                <tr>
                  <th scope="col">Middle card</th>
                  <th scope="col">Dealt first</th>
                  <th scope="col">Andar</th>
                  <th scope="col">Bahar</th>
                </tr>
              </thead>
              <tbody>
                {MAIN_BETS.map((row) => (
                  <tr key={row.middle}>
                    <th scope="row">{row.middle}</th>
                    <td>{row.first}</td>
                    <td>{row.andar}</td>
                    <td>{row.bahar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>First card</h2>
          <p>Bet that the first card on Andar, or the first card on Bahar, matches the middle card’s rank.</p>
          <div className="rules-table-wrap">
            <table>
              <caption>First-card payouts</caption>
              <thead>
                <tr>
                  <th scope="col">Middle card</th>
                  <th scope="col">1st Andar</th>
                  <th scope="col">1st Bahar</th>
                </tr>
              </thead>
              <tbody>
                {FIRST_CARD.map((row) => (
                  <tr key={row.middle}>
                    <th scope="row">{row.middle}</th>
                    <td>{row.andar}</td>
                    <td>{row.bahar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>First 3</h2>
          <p>This bet uses the middle card and the first card on each side. Only the best hand is paid.</p>
          <ul className="rules-hands">
            {FIRST_THREE.map((hand) => (
              <li key={hand.hand}>
                <span>
                  <strong>{hand.hand}</strong>
                  <small>{hand.detail}</small>
                </span>
                <b>{hand.odds}</b>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Number of cards</h2>
          <p>Bet on how many cards are dealt before a rank matches the middle card.</p>
          <div className="rules-table-wrap">
            <table>
              <caption>Card-count payouts</caption>
              <thead>
                <tr>
                  <th scope="col">Cards dealt</th>
                  <th scope="col">Payout</th>
                </tr>
              </thead>
              <tbody>
                {CARD_RANGES.map((range) => (
                  <tr key={range.id}>
                    <th scope="row">{range.name}</th>
                    <td>{formatOdds(range.odds)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2>Payouts</h2>
          <p>A quote of 1:X pays X as profit for every 1 staked, and the stake is returned as well. A ₹10 bet at 1:0.9 returns ₹19.</p>
          <p>Malfunction voids all wins and plays.</p>
        </section>
      </div>
      </div>
    </main>
  )
}
