import { useEffect, useRef, useState } from 'react'
import mandala from './assets/Ornate Crimson Damask Mandala.webp'
import Header from './components/Header.jsx'
import BetBoard from './components/BetBoard.jsx'
import WinPopup from './components/WinPopup.jsx'
import BackgroundSound, { BETTING_WINDOW_MS, NEXT_ROUND_DELAY_MS } from './components/BackgroundSound.jsx'
import { dealGuestRound, fetchPlayMode, formatInr, rememberSession, startGuestRound, startGuestSession, startLiveSession, transferLive } from './api/guestSession.js'
import { connectBetSocket, socketUrl } from './game/betSocket.js'
import { exitGame } from './game/exitGame.js'
import { missingLaunchFields, readLaunchParams, rememberLaunchSearch, storedLaunchSearch } from './game/launch.js'
import { clearLiveRound, pendingLiveRound, rememberDebit, rememberWin } from './game/recovery.js'
import { firstSide, boardOdds, settleStakes, winningBetIds } from './game/rules.js'

const DEAL_STEP_MS = 1200
const PREVIEW_MS = 3000
const RESULT_HOLD_MS = 5000
const WIN_POPUP_DELAY_MS = 2000

async function recoverLiveRound(session) {
  const pending = pendingLiveRound(sessionStorage)
  if (!pending || pending.gid !== session.gid) return session
  try {
    if (pending.winAmount > 0) {
      const wallet = await transferLive(session.token, {
        roundId: pending.roundId,
        gameType: 'win',
        bet: 0,
        win: pending.winAmount,
        tranId: pending.winTranId,
      })
      clearLiveRound(sessionStorage)
      return { ...session, wallet: { ...session.wallet, balance: wallet.balance, currency: wallet.currency || session.wallet.currency } }
    }
    const bet = (pending.debits || []).reduce((sum, amount) => sum + Number(amount), 0)
    if (bet <= 0) return session
    const wallet = await transferLive(session.token, {
      roundId: pending.roundId,
      gameType: 'refund',
      bet,
      win: 0,
      tranId: pending.refundTranId,
    })
    clearLiveRound(sessionStorage)
    return { ...session, wallet: { ...session.wallet, balance: wallet.balance, currency: wallet.currency || session.wallet.currency } }
  } catch (error) {
    if (error.sessionClosed && !(pending.winAmount > 0)) throw error
    return session
  }
}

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
  const [launchError, setLaunchError] = useState(null)
  const [walletNotice, setWalletNotice] = useState(null)
  const [tableClosed, setTableClosed] = useState(false)
  const [musicOn, setMusicOn] = useState(() => sessionStorage.getItem('andar-bahar-music') !== 'off')
  const sessionRef = useRef(session)
  const roundRef = useRef(round)
  const liveWinSent = useRef(null)
  const betsRef = useRef(null)
  const onAcceptedRef = useRef(() => {})
  const onRefusedRef = useRef(() => {})
  sessionRef.current = session
  roundRef.current = round
  onAcceptedRef.current = (ack) => {
    if (!ack?.roundId || ack.roundId !== roundRef.current?.roundId) return
    const playing = sessionRef.current
    if (playing?.player?.guest === false) {
      rememberDebit(sessionStorage, playing.gid, ack.roundId, Number(ack.amount))
      if (ack.balance != null) {
        setSession((current) => (current ? { ...current, wallet: { ...current.wallet, balance: ack.balance, currency: current.wallet.currency } } : current))
      }
    }
    setWalletNotice(null)
    setStakes((current) => ({ ...current, [ack.spotId]: (Number(current[ack.spotId]) || 0) + Number(ack.amount) }))
  }
  onRefusedRef.current = (ack) => {
    if (ack.sessionClosed) {
      setTableClosed(true)
      setWalletNotice('Session ended. Return to the lobby.')
      return
    }
    setWalletNotice(ack.message || 'The bet was refused')
  }

  useEffect(() => {
    let cancelled = false
    fetchPlayMode()
      .catch(() => ({ live: false }))
      .then((mode) => {
        if (cancelled) return null
        if (!mode.live) return startGuestSession()
        const fromUrl = readLaunchParams(window.location.search)
        const launch = missingLaunchFields(fromUrl).length ? readLaunchParams(storedLaunchSearch()) : fromUrl
        if (missingLaunchFields(launch).length) throw new Error('Open this game from the lobby')
        rememberLaunchSearch(missingLaunchFields(fromUrl).length ? storedLaunchSearch() : window.location.search)
        return startLiveSession(launch).then((session) => recoverLiveRound(session))
      })
      .then((next) => {
        if (!cancelled && next) setSession(next)
      })
      .catch((error) => {
        if (cancelled) return
        if (error.sessionClosed) setTableClosed(true)
        setLaunchError(error.sessionClosed ? 'Session ended. Return to the lobby.' : error.message)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!session?.token) return undefined
    const client = connectBetSocket({
      url: socketUrl(),
      token: session.token,
      onAccepted: (ack) => onAcceptedRef.current(ack),
      onRefused: (ack) => onRefusedRef.current(ack),
    })
    betsRef.current = client
    return () => {
      betsRef.current = null
      client.close()
    }
  }, [session?.token])

  useEffect(() => {
    betsRef.current?.watch(round?.roundId ?? null)
  }, [round?.roundId, session?.token])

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
    const playing = sessionRef.current
    if (playing?.player?.guest === false) {
      if (liveWinSent.current === round.roundId || playing.settledRoundId === round.roundId) return undefined
      liveWinSent.current = round.roundId
      if (returned <= 0) {
        clearLiveRound(sessionStorage)
        setSession((current) => (current ? { ...current, settledRoundId: round.roundId } : current))
        return undefined
      }
      const tranId = `${playing.gid}-${round.roundId}-win`
      rememberWin(sessionStorage, playing.gid, round.roundId, returned)
      transferLive(playing.token, {
        roundId: round.roundId,
        gameType: 'win',
        bet: 0,
        win: returned,
        tranId,
      })
        .then((wallet) => {
          clearLiveRound(sessionStorage)
          setSession((current) => (current ? { ...current, settledRoundId: round.roundId, wallet: { ...current.wallet, balance: wallet.balance, currency: wallet.currency || current.wallet.currency } } : current))
        })
        .catch(() => {})
      return undefined
    }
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
  }, [phase, session?.token])

  useEffect(() => {
    if (phase !== 'clear' || !clearReady || !pendingRound) return undefined
    setDealt(null)
    setShown(0)
    setStakes({})
    setSession((current) => {
      if (!current?.settledRoundId) return current
      const next = { ...current, settledRoundId: null }
      if (current.player?.guest !== false) rememberSession(next)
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

  const livePlayer = session?.player?.guest === false

  const applyWallet = (current, wallet) => (
    current
      ? { ...current, wallet: { ...current.wallet, balance: wallet.balance, currency: wallet.currency || current.wallet.currency } }
      : current
  )

  const noteWalletError = (error) => {
    if (error.sessionClosed) {
      setTableClosed(true)
      setWalletNotice('Session ended. Return to the lobby.')
      return
    }
    if (error.refused) setWalletNotice(error.message)
  }

  const placeStake = (id, amount) => {
    if (!session || amount <= 0 || tableClosed || phase !== 'betting' || !round?.roundId) return false
    if (livePlayer ? amount > walletBalance : totalStake + amount > walletBalance) return false
    const tranId = livePlayer
      ? `${session.gid}-${round.roundId}-bet-${crypto.randomUUID()}`
      : `guest-${round.roundId}-${crypto.randomUUID()}`
    betsRef.current?.place({ tranId, roundId: round.roundId, spotId: id, amount })
    return true
  }

  const resetStakes = () => {
    if (phase !== 'betting') return
    if (!livePlayer) {
      if (round?.roundId) betsRef.current?.clear(round.roundId)
      setStakes({})
      return
    }
    if (livePlayer) {
      if (!round?.roundId || totalStake <= 0) return
      const tranId = pendingLiveRound(sessionStorage)?.refundTranId || `${session.gid}-${round.roundId}-refund`
      transferLive(session.token, { roundId: round.roundId, gameType: 'refund', bet: totalStake, win: 0, tranId })
        .then((wallet) => {
          clearLiveRound(sessionStorage)
          betsRef.current?.clear(round.roundId)
          setWalletNotice(null)
          setSession((current) => applyWallet(current, wallet))
          setStakes({})
        })
        .catch(noteWalletError)
      return
    }
    setStakes({})
  }

  return (
    <div className="table-page">
      <div className="stage" data-round-phase={phase}>
        <img src={mandala} alt="Crimson damask mandala" className="table-art" />
        <Header
          name={session?.player.name ?? (launchError ? '' : 'Guest')}
          balance={
            launchError
              ?? (session
                ? session.wallet?.balance == null
                  ? session.wallet.currency
                  : formatInr(livePlayer || roundSettled ? walletBalance : walletBalance - totalStake)
                : '…')
          }
          notice={walletNotice}
          closeUrl={session?.closeUrl ?? null}
          onExit={() => exitGame(session?.closeUrl)}
          musicOn={musicOn}
          onToggleMusic={() => {
            setMusicOn((on) => {
              const next = !on
              sessionStorage.setItem('andar-bahar-music', next ? 'on' : 'off')
              return next
            })
          }}
          roundId={phase === 'clear' ? null : round?.roundId ?? null}
          secondsLeft={phase === 'betting' ? secondsLeft : null}
          windowCard={phase === 'clear' ? null : round?.card}
          andar={showResult ? andarShown : []}
          bahar={showResult ? baharShown : []}
          matchedSide={phase === 'result' ? matchedSide : null}
        />
        <BetBoard
          key={round?.roundId ?? 'pending'}
          open={phase === 'betting' && Boolean(session) && !tableClosed}
          cardCount={showResult ? shown : 0}
          stakes={stakes}
          odds={boardOdds(round?.card?.suit)}
          winning={phase === 'result' && dealt && round?.card ? winningBetIds(round.card, dealt) : []}
          winner={phase === 'result' ? matchedSide : null}
          onPlaceStake={placeStake}
          onResetStakes={resetStakes}
        />
        <WinPopup side={matchedSide} amount={showWinPopup ? winAmount : 0} />
        <BackgroundSound
          musicOn={musicOn}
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
