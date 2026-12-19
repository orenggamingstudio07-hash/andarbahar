import { useEffect, useRef, useState } from 'react'
import mandala from './assets/Ornate Crimson Damask Mandala.webp'
import Header from './components/Header.jsx'
import BetBoard from './components/BetBoard.jsx'
import BetNotice from './components/BetNotice.jsx'
import WinPopup from './components/WinPopup.jsx'
import BackgroundSound from './components/BackgroundSound.jsx'
import { fetchCurrentRound, fetchPlayMode, formatInr, rememberSession, startGuestSession, startLiveSession, transferLive } from './api/guestSession.js'
import { connectBetSocket, socketUrl } from './game/betSocket.js'
import { exitGame } from './game/exitGame.js'
import { missingLaunchFields, readLaunchParams, rememberLaunchSearch, storedLaunchSearch } from './game/launch.js'
import { clearLiveRound, pendingLiveRound, rememberDebit, rememberWin } from './game/recovery.js'
import { firstSide, boardOdds, settleStakes, winningBetIds } from './game/rules.js'
import { bettingSeconds, cardsShown, phaseFor } from './game/tableRound.js'

const WIN_POPUP_DELAY_MS = 2000
const ROUND_STAKE_LIMIT = 10000

function paise(value) {
  return Math.round(Number(value) * 100)
}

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
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [session, setSession] = useState(null)
  const [round, setRound] = useState(null)
  const [dealt, setDealt] = useState(null)
  const [shown, setShown] = useState(0)
  const [stakes, setStakes] = useState({})
  const [showWinPopup, setShowWinPopup] = useState(false)
  const [launchError, setLaunchError] = useState(null)
  const [walletNotice, setWalletNotice] = useState(null)
  const [betNotice, setBetNotice] = useState(null)
  const [tableClosed, setTableClosed] = useState(false)
  const [musicOn, setMusicOn] = useState(() => sessionStorage.getItem('andar-bahar-music') !== 'off')
  const [sfxOn, setSfxOn] = useState(() => sessionStorage.getItem('andar-bahar-sfx') !== 'off')
  const [welcomePending, setWelcomePending] = useState(true)
  const [roundStakeLimit, setRoundStakeLimit] = useState(ROUND_STAKE_LIMIT)
  const sessionRef = useRef(session)
  const roundRef = useRef(round)
  const clockSkew = useRef(0)
  const liveWinSent = useRef(null)
  const pendingStake = useRef(new Map())
  const betsRef = useRef(null)
  const onAcceptedRef = useRef(() => {})
  const onRefusedRef = useRef(() => {})
  const betNoticeTimer = useRef(0)
  const flashBetNoticeRef = useRef(() => {})
  flashBetNoticeRef.current = (message) => {
    window.clearTimeout(betNoticeTimer.current)
    setBetNotice({ id: Date.now(), message })
    betNoticeTimer.current = window.setTimeout(() => setBetNotice(null), 1500)
  }
  sessionRef.current = session
  roundRef.current = round
  onAcceptedRef.current = (ack) => {
    if (ack?.tranId) pendingStake.current.delete(ack.tranId)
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
  onRefusedRef.current = (ack, bet) => {
    if (bet?.tranId) pendingStake.current.delete(bet.tranId)
    if (ack.sessionClosed) {
      setTableClosed(true)
      setWalletNotice('Session ended. Return to the lobby.')
      return
    }
    const message = ack.message || ''
    if (/limit/i.test(message)) {
      flashBetNoticeRef.current(message)
      return
    }
    if (/balance|fund/i.test(message)) {
      flashBetNoticeRef.current('Not enough balance')
      return
    }
    setWalletNotice(message || 'The bet was refused')
  }

  useEffect(() => {
    let cancelled = false
    fetchPlayMode()
      .catch(() => ({ live: false }))
      .then((mode) => {
        if (cancelled) return null
        const limit = Number(mode?.roundBetLimit)
        if (limit > 0) setRoundStakeLimit(limit)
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
      onRefused: (ack, bet) => onRefusedRef.current(ack, bet),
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
    let timer = 0
    let lastFetch = 0

    const sync = () => {
      lastFetch = Date.now()
      return fetchCurrentRound(token)
        .then((next) => {
          if (cancelled || !next?.roundId) return
          const serverTime = Date.parse(next.serverTime)
          if (Number.isFinite(serverTime)) clockSkew.current = serverTime - Date.now()
          setRound((current) => (
            current
            && current.roundId === next.roundId
            && current.status === next.status
            && (current.andar?.length || 0) === (next.andar?.length || 0)
              ? current
              : next
          ))
        })
        .catch(() => {})
    }

    const tick = () => {
      const current = roundRef.current
      const now = Date.now() + clockSkew.current
      if (current) {
        const nextPhase = phaseFor(current, now)
        setPhase((value) => (value === nextPhase ? value : nextPhase))
        const left = bettingSeconds(current, now)
        setSecondsLeft((value) => (value === left ? value : left))
        if (current.status === 'FINISHED') {
          const count = cardsShown(current, now)
          setShown((value) => (value === count ? value : count))
          setDealt((value) => (value?.roundId === current.roundId ? value : current))
        }
        const boundary = Date.parse(current.status === 'FINISHED' ? current.nextRoundAt : current.bettingClosesAt)
        if (Number.isFinite(boundary) && now >= boundary && Date.now() - lastFetch >= 1000) sync()
      } else if (Date.now() - lastFetch >= 1000) {
        sync()
      }
      timer = window.setTimeout(tick, 200)
    }

    sync()
    timer = window.setTimeout(tick, 200)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [session?.token])

  useEffect(() => {
    if (!round?.roundId) return undefined
    pendingStake.current.clear()
    setDealt(null)
    setShown(0)
    setStakes({})
    setShowWinPopup(false)
    setSession((current) => {
      if (!current?.settledRoundId) return current
      const next = { ...current, settledRoundId: null }
      if (current.player?.guest !== false) rememberSession(next)
      return next
    })
    return undefined
  }, [round?.roundId])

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
    const waiting = [...pendingStake.current.values()].reduce((sum, value) => sum + paise(value), 0)
    const nextStake = paise(totalStake) + waiting + paise(amount)
    if (nextStake > paise(roundStakeLimit)) {
      flashBetNoticeRef.current(`A round is limited to ₹${roundStakeLimit.toLocaleString('en-IN')}`)
      return false
    }
    if (livePlayer ? amount > walletBalance : nextStake > paise(walletBalance)) {
      flashBetNoticeRef.current('Not enough balance')
      return false
    }
    const tranId = livePlayer
      ? `${session.gid}-${round.roundId}-bet-${crypto.randomUUID()}`
      : `guest-${round.roundId}-${crypto.randomUUID()}`
    pendingStake.current.set(tranId, amount)
    betsRef.current?.place({ tranId, roundId: round.roundId, spotId: id, amount })
    return true
  }

  const resetStakes = () => {
    if (phase !== 'betting') return
    pendingStake.current.clear()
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
          sfxOn={sfxOn}
          onToggleSfx={() => {
            setSfxOn((on) => {
              const next = !on
              sessionStorage.setItem('andar-bahar-sfx', next ? 'on' : 'off')
              return next
            })
          }}
          roundId={welcomePending || phase === 'clear' ? null : round?.roundId ?? null}
          videoRoundId={round?.roundId ?? null}
          secondsLeft={!welcomePending && phase === 'betting' ? secondsLeft : null}
          windowCard={welcomePending || phase === 'clear' ? null : round?.card}
          phase={phase}
          welcomePending={welcomePending}
          onWelcomeEnd={() => setWelcomePending(false)}
          spinMs={
            !welcomePending && phase === 'preview' && round?.bettingOpensAt
              ? Math.max(0, Date.parse(round.bettingOpensAt) - (Date.now() + clockSkew.current))
              : 0
          }
          andar={!welcomePending && showResult ? andarShown : []}
          bahar={!welcomePending && showResult ? baharShown : []}
          matchedSide={!welcomePending && phase === 'result' ? matchedSide : null}
        />
        <BetBoard
          key={round?.roundId ?? 'pending'}
          open={!welcomePending && phase === 'betting' && Boolean(session) && !tableClosed}
          cardCount={!welcomePending && showResult ? shown : 0}
          stakes={stakes}
          odds={boardOdds(round?.card?.suit)}
          winning={!welcomePending && phase === 'result' && dealt && round?.card ? winningBetIds(round.card, dealt) : []}
          winner={!welcomePending && phase === 'result' ? matchedSide : null}
          onPlaceStake={placeStake}
          onResetStakes={resetStakes}
        />
        <WinPopup side={matchedSide} amount={!welcomePending && showWinPopup ? winAmount : 0} />
        {betNotice ? <BetNotice key={betNotice.id} message={betNotice.message} /> : null}
        <BackgroundSound
          musicOn={musicOn}
          sfxOn={sfxOn}
          bettingStartVoiceEnabled={false}
          winVoiceEnabled={false}
          roundId={round?.roundId ?? null}
          bettingId={!welcomePending && phase === 'betting' ? round?.roundId ?? null : null}
          closesAt={round?.bettingClosesAt ? Date.parse(round.bettingClosesAt) - clockSkew.current : null}
          winner={!welcomePending && phase === 'result' ? matchedSide : null}
        />
      </div>
    </div>
  )
}

export default App
