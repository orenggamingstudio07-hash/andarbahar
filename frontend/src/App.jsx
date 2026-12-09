import { useEffect, useState } from 'react'
import mandala from './assets/Ornate Crimson Damask Mandala.webp'
import Header from './components/Header.jsx'
import BetBoard from './components/BetBoard.jsx'
import BackgroundSound, { BETTING_WINDOW_MS, NEXT_ROUND_DELAY_MS } from './components/BackgroundSound.jsx'
import { dealGuestRound, formatInr, startGuestRound, startGuestSession } from './api/guestSession.js'

const DEAL_STEP_MS = 1200
const PREVIEW_MS = 3000
const RESULT_HOLD_MS = 5000

function App() {
  const [phase, setPhase] = useState('preview')
  const [windowId, setWindowId] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [session, setSession] = useState(null)
  const [round, setRound] = useState(null)
  const [pendingRound, setPendingRound] = useState(null)
  const [clearReady, setClearReady] = useState(false)
  const [dealt, setDealt] = useState(null)
  const [shown, setShown] = useState(0)
  const [stake, setStake] = useState(0)

  useEffect(() => {
    let cancelled = false
    startGuestSession()
      .then((next) => {
        if (!cancelled) setSession(next)
      })
      .catch(() => {
        if (!cancelled) setSession(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!session?.token) return undefined
    let cancelled = false
    startGuestRound(session.token)
      .then((next) => {
        if (!cancelled) setRound(next)
      })
      .catch(() => {
        if (!cancelled) setRound(null)
      })
    return () => {
      cancelled = true
    }
  }, [session])

  useEffect(() => {
    if (phase !== 'dealing' || !session?.token || !round?.roundId || round.status !== 'BEFORE_START') return undefined
    let cancelled = false
    dealGuestRound(session.token, round.roundId)
      .then((next) => {
        if (!cancelled) setDealt(next)
      })
      .catch(() => {
        if (!cancelled) setDealt(null)
      })
    return () => {
      cancelled = true
    }
  }, [phase, session, round])

  useEffect(() => {
    if (!dealt) return undefined
    const total = dealt.andar.length + dealt.bahar.length
    let index = 0
    setShown(0)
    const timer = window.setInterval(() => {
      index += 1
      setShown(index)
      if (index >= total) window.clearInterval(timer)
    }, DEAL_STEP_MS)
    return () => window.clearInterval(timer)
  }, [dealt])

  const walletBalance = session ? Number(session.wallet.balance) : 0
  const totalDealt = dealt ? dealt.andar.length + dealt.bahar.length : 0
  const andarShown = dealt ? dealt.andar.slice(0, Math.ceil(shown / 2)) : []
  const baharShown = dealt ? dealt.bahar.slice(0, Math.floor(shown / 2)) : []
  const matchedSide = dealt && shown >= totalDealt && totalDealt > 0 ? dealt.winner : null

  useEffect(() => {
    if (phase === 'dealing' && matchedSide) setPhase('result')
  }, [phase, matchedSide])

  useEffect(() => {
    if (phase !== 'result') return undefined
    const timer = window.setTimeout(() => {
      setPhase((current) => (current === 'result' ? 'clear' : current))
    }, RESULT_HOLD_MS)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (phase !== 'clear' || !session?.token) return undefined
    let cancelled = false
    setClearReady(false)
    setPendingRound(null)
    const timer = window.setTimeout(() => {
      if (!cancelled) setClearReady(true)
    }, NEXT_ROUND_DELAY_MS)
    startGuestRound(session.token)
      .then((next) => {
        if (!cancelled) setPendingRound(next)
      })
      .catch(() => {
        if (!cancelled) setPendingRound(null)
      })
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [phase, session])

  useEffect(() => {
    if (phase !== 'clear' || !clearReady || !pendingRound) return undefined
    setDealt(null)
    setShown(0)
    setStake(0)
    setRound(pendingRound)
    setPendingRound(null)
    setClearReady(false)
    setPhase('preview')
    return undefined
  }, [phase, clearReady, pendingRound])

  useEffect(() => {
    if (phase !== 'preview' || !round?.roundId) return undefined
    const timer = window.setTimeout(() => setPhase('betting'), PREVIEW_MS)
    return () => window.clearTimeout(timer)
  }, [phase, round])

  useEffect(() => {
    if (!windowId) return undefined
    const endsAt = Date.now() + BETTING_WINDOW_MS
    let interval = 0
    const tick = () => {
      const left = Math.ceil((endsAt - Date.now()) / 1000)
      if (left <= 0) {
        setSecondsLeft(null)
        window.clearInterval(interval)
        return
      }
      setSecondsLeft(left)
    }
    tick()
    interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [windowId])

  const showResult = phase === 'dealing' || phase === 'result'

  const placeStake = (amount) => {
    if (!session || amount > walletBalance) return false
    setStake(amount)
    return true
  }

  return (
    <div className="flex h-dvh w-full items-end justify-center overflow-hidden bg-white">
      <div className="relative h-dvh w-fit max-w-full" data-round-phase={phase}>
        <img
          src={mandala}
          alt="Crimson damask mandala"
          className="block h-dvh w-auto max-w-full object-contain object-bottom"
        />
        <Header
          name={session?.player.name ?? 'Guest'}
          balance={session ? formatInr(walletBalance - stake) : '…'}
          roundId={phase === 'clear' ? null : round?.roundId ?? null}
          secondsLeft={phase === 'betting' ? secondsLeft : null}
          windowCard={phase === 'clear' ? null : round?.card}
          andar={showResult ? andarShown : []}
          bahar={showResult ? baharShown : []}
          matchedSide={phase === 'result' ? matchedSide : null}
        />
        <BetBoard
          key={round?.roundId ?? 'pending'}
          open={phase === 'betting' && Boolean(session)}
          cardCount={showResult ? shown : 0}
          onPlaceStake={placeStake}
          onClearStake={() => setStake(0)}
        />
        <BackgroundSound
          roundId={round?.roundId ?? null}
          bettingId={phase === 'betting' ? round?.roundId ?? null : null}
          winner={phase === 'result' ? matchedSide : null}
          onBettingStarted={() => {
            setWindowId((current) => current + 1)
          }}
          onBettingClosed={() => {
            setSecondsLeft(null)
            setPhase('dealing')
          }}
        />
      </div>
    </div>
  )
}

export default App
