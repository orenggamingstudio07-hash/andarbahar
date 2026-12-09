import { useEffect, useState } from 'react'
import mandala from './assets/Ornate Crimson Damask Mandala.webp'
import Header from './components/Header.jsx'
import BetBoard from './components/BetBoard.jsx'
import WinPopup from './components/WinPopup.jsx'
import BackgroundSound, { BETTING_WINDOW_MS, NEXT_ROUND_DELAY_MS } from './components/BackgroundSound.jsx'
import { dealGuestRound, formatInr, rememberSession, startGuestRound, startGuestSession } from './api/guestSession.js'
import { firstSide, boardOdds, settleStakes, winningBetIds } from './game/rules.js'

const DEAL_STEP_MS = 1200
const PREVIEW_MS = 3000
const RESULT_HOLD_MS = 5000
const WIN_POPUP_DELAY_MS = 2000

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
  const [stakes, setStakes] = useState({})
  const [showWinPopup, setShowWinPopup] = useState(false)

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
    const token = session?.token
    if (!token) return undefined
    let cancelled = false
    startGuestRound(token)
      .then((next) => {
        if (!cancelled) setRound(next)
      })
      .catch(() => {
        if (!cancelled) setRound(null)
      })
    return () => {
      cancelled = true
    }
  }, [session?.token])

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
  const totalStake = Object.values(stakes).reduce((sum, amount) => sum + amount, 0)
  const totalDealt = dealt ? dealt.andar.length + dealt.bahar.length : 0
  const baharFirst = firstSide(round?.card?.suit) === 'BAHAR'
  const andarShown = dealt ? dealt.andar.slice(0, baharFirst ? Math.floor(shown / 2) : Math.ceil(shown / 2)) : []
  const baharShown = dealt ? dealt.bahar.slice(0, baharFirst ? Math.ceil(shown / 2) : Math.floor(shown / 2)) : []
  const matchedSide = dealt && shown >= totalDealt && totalDealt > 0 ? dealt.winner : null
  const roundSettled = session?.settledRoundId === round?.roundId
  const winAmount =
    phase === 'result' && dealt?.roundId === round?.roundId && round?.card
      ? settleStakes(stakes, round.card, dealt)
      : 0

  useEffect(() => {
    if (phase === 'dealing' && matchedSide) setPhase('result')
  }, [phase, matchedSide])

  useEffect(() => {
    if (phase !== 'result' || !dealt || dealt.roundId !== round?.roundId || !round.card) return undefined
    const returned = settleStakes(stakes, round.card, dealt)
    setSession((current) => {
      if (!current || current.settledRoundId === round.roundId) return current
      const balance = Math.round((Number(current.wallet.balance) - totalStake + returned) * 100) / 100
      const next = {
        ...current,
        settledRoundId: round.roundId,
        wallet: { ...current.wallet, balance },
      }
      rememberSession(next)
      return next
    })
    return undefined
  }, [phase, dealt, round, stakes, totalStake])

  useEffect(() => {
    if (phase !== 'result' || winAmount <= 0) return undefined
    const timer = window.setTimeout(() => setShowWinPopup(true), WIN_POPUP_DELAY_MS)
    return () => {
      window.clearTimeout(timer)
      setShowWinPopup(false)
    }
  }, [phase, winAmount])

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
    setStakes({})
    setSession((current) => {
      if (!current?.settledRoundId) return current
      const next = { ...current, settledRoundId: null }
      rememberSession(next)
      return next
    })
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

  const placeStake = (id, amount) => {
    if (!session || amount <= 0 || totalStake + amount > walletBalance) return false
    setStakes((current) => ({ ...current, [id]: (current[id] ?? 0) + amount }))
    return true
  }

  const resetStakes = () => {
    if (phase !== 'betting') return
    setStakes({})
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
          balance={session ? formatInr(roundSettled ? walletBalance : walletBalance - totalStake) : '…'}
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
          stakes={stakes}
          odds={boardOdds(round?.card?.suit)}
          winning={phase === 'result' && dealt && round?.card ? winningBetIds(round.card, dealt) : []}
          onPlaceStake={placeStake}
          onResetStakes={resetStakes}
        />
        <WinPopup side={matchedSide} amount={showWinPopup ? winAmount : 0} />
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
