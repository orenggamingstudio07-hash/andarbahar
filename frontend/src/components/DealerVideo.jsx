import { useEffect, useRef, useState } from 'react'
import {
  DEALER_VIDEO_FILES,
  dealerClipKey,
  dealerVideoMode,
  dealerVideoSrc,
  hasDealerVoice,
  shouldLoopDealerVideo,
} from '../game/dealerVideo.js'
import './DealerVideo.css'

const MODES = Object.keys(DEALER_VIDEO_FILES)
const DISSOLVE_MS = 650
const AUDIO_FADE_MS = 320

const VIDEO_LABEL = {
  welcome: 'Dealer welcoming players to the new round',
  idle: 'Dealer waiting for the middle card',
  andarWin: 'Andar wins',
  baharWin: 'Bahar wins',
}

function fadeVideoVolume(video, durationMs, isCancelled) {
  const start = performance.now()
  video.volume = 0
  const tick = (now) => {
    if (isCancelled()) return
    const t = Math.min(1, (now - start) / Math.max(1, durationMs))
    video.volume = t * t * (3 - 2 * t)
    if (t < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

export default function DealerVideo({
  welcomePending = false,
  phase = 'preview',
  roundId = null,
  winner = null,
  sfxOn = true,
  onWelcomeEnd,
}) {
  const videoRefs = useRef({})
  const audioActive = useRef(false)
  const sfxOnRef = useRef(sfxOn)
  const onWelcomeEndRef = useRef(onWelcomeEnd)
  const shownModeRef = useRef(null)
  const [winHold, setWinHold] = useState(null)
  const [doneKeys, setDoneKeys] = useState([])
  const [transition, setTransition] = useState(() => ({
    outgoing: null,
    visible: welcomePending ? 'welcome' : 'idle',
  }))

  useEffect(() => {
    sfxOnRef.current = sfxOn
    onWelcomeEndRef.current = onWelcomeEnd
  }, [sfxOn, onWelcomeEnd])

  const activeWinMode =
    winHold && (phase === 'result' || phase === 'clear') && !doneKeys.includes(winHold.key)
      ? winHold.mode
      : null

  const mode = dealerVideoMode({ welcomePending, activeWinMode, phase, winner, roundId, doneKeys })
  const currentClipKey = winHold?.mode === mode ? winHold.key : dealerClipKey(mode, roundId, winner)
  const clipKeyRef = useRef(currentClipKey)
  useEffect(() => {
    clipKeyRef.current = currentClipKey
  }, [currentClipKey])

  const baseUrl = import.meta.env.BASE_URL || '/'

  useEffect(() => {
    const emitAudio = (active) => {
      if (audioActive.current === active) return
      audioActive.current = active
      window.dispatchEvent(new Event(active ? 'andar-bahar-dealer-audio-start' : 'andar-bahar-dealer-audio-end'))
    }

    const activeVideo = videoRefs.current[mode]
    const previousMode = shownModeRef.current
    const outgoingMode = previousMode && previousMode !== mode ? previousMode : null
    let cancelled = false
    let unlock = null
    let cleanupTimer = 0
    let revealFrame = 0

    // Pause any clips that are neither the incoming nor the currently-dissolving outgoing layer.
    MODES.forEach((key) => {
      const el = videoRefs.current[key]
      if (!el || key === mode || key === outgoingMode) return
      el.pause()
      if (key !== 'idle' && el.currentTime > 0.01) el.currentTime = 0
    })

    if (!activeVideo) {
      emitAudio(false)
      return undefined
    }

    const voiced = hasDealerVoice(mode)
    const loop = shouldLoopDealerVideo(mode)
    activeVideo.loop = loop
    if (!loop && activeVideo.currentTime > 0.01) activeVideo.currentTime = 0

    const wantSound = voiced && sfxOnRef.current
    activeVideo.muted = !wantSound
    if (!wantSound) activeVideo.volume = 1

    const markClipDone = () => {
      const doneKey = clipKeyRef.current
      if (doneKey) {
        setDoneKeys((prev) => (prev.includes(doneKey) ? prev : [...prev.slice(-16), doneKey]))
      }
      if (mode === 'welcome') {
        onWelcomeEndRef.current?.()
        return
      }
      if (mode === 'andarWin' || mode === 'baharWin') setWinHold(null)
    }

    const revealAndFinishDissolve = () => {
      if (cancelled) return
      if (!outgoingMode) {
        shownModeRef.current = mode
        setTransition({ outgoing: null, visible: mode })
        return
      }
      // Keep the outgoing video solid underneath while the incoming clip starts fading in from 0 -> 1.
      setTransition({ outgoing: outgoingMode, visible: null })
      revealFrame = requestAnimationFrame(() => {
        if (cancelled) return
        revealFrame = requestAnimationFrame(() => {
          if (cancelled) return
          shownModeRef.current = mode
          setTransition({ outgoing: outgoingMode, visible: mode })
          cleanupTimer = window.setTimeout(() => {
            if (cancelled) return
            const outEl = videoRefs.current[outgoingMode]
            if (outEl) {
              outEl.pause()
              // Pre-cue non-idle clips back to frame 0 once hidden so the next transition is instant.
              if (outgoingMode !== 'idle') outEl.currentTime = 0
            }
            setTransition((current) => (current.outgoing === outgoingMode ? { ...current, outgoing: null } : current))
          }, DISSOLVE_MS + 40)
        })
      })
    }

    const startAudioFade = () => {
      if (wantSound && !activeVideo.muted && outgoingMode) {
        fadeVideoVolume(activeVideo, AUDIO_FADE_MS, () => cancelled)
      } else {
        activeVideo.volume = 1
      }
    }

    const tryPlay = () => {
      const playPromise = activeVideo.play()
      if (!playPromise) {
        startAudioFade()
        emitAudio(wantSound)
        revealAndFinishDissolve()
        return
      }
      playPromise
        .then(() => {
          if (cancelled) {
            activeVideo.pause()
            return
          }
          startAudioFade()
          emitAudio(!activeVideo.muted && voiced)
          revealAndFinishDissolve()
        })
        .catch(() => {
          if (cancelled) return
          // If unmuted autoplay is blocked, start muted right away and unmute on the first user gesture.
          if (!activeVideo.muted) {
            activeVideo.muted = true
            activeVideo.play()
              .then(() => {
                if (cancelled) return
                revealAndFinishDissolve()
              })
              .catch(markClipDone)
            emitAudio(false)
            unlock = () => {
              if (cancelled || !sfxOnRef.current) return
              activeVideo.muted = false
              activeVideo.volume = 1
              emitAudio(true)
              window.removeEventListener('pointerdown', unlock)
              window.removeEventListener('keydown', unlock)
              unlock = null
            }
            window.addEventListener('pointerdown', unlock)
            window.addEventListener('keydown', unlock)
          } else {
            markClipDone()
          }
        })
    }

    tryPlay()

    return () => {
      cancelled = true
      cancelAnimationFrame(revealFrame)
      window.clearTimeout(cleanupTimer)
      if (unlock) {
        window.removeEventListener('pointerdown', unlock)
        window.removeEventListener('keydown', unlock)
      }
      emitAudio(false)
    }
  }, [mode])

  useEffect(() => {
    const activeVideo = videoRefs.current[mode]
    if (!activeVideo) return
    const voiced = hasDealerVoice(mode)
    if (!voiced) {
      activeVideo.muted = true
      return
    }
    activeVideo.muted = !sfxOn
    if (sfxOn) activeVideo.volume = 1
    const nowActive = sfxOn && !activeVideo.paused
    if (audioActive.current !== nowActive) {
      audioActive.current = nowActive
      window.dispatchEvent(new Event(nowActive ? 'andar-bahar-dealer-audio-start' : 'andar-bahar-dealer-audio-end'))
    }
  }, [sfxOn, mode])

  useEffect(() => () => {
    if (audioActive.current) {
      audioActive.current = false
      window.dispatchEvent(new Event('andar-bahar-dealer-audio-end'))
    }
  }, [])

  const handlePlay = (key) => {
    if (key === 'andarWin' || key === 'baharWin') {
      const winKey = clipKeyRef.current
      if (winKey) setWinHold({ key: winKey, mode: key })
    }
  }

  const handleDone = (key) => {
    if (mode !== key) return
    const doneKey = clipKeyRef.current
    if (doneKey) {
      setDoneKeys((prev) => (prev.includes(doneKey) ? prev : [...prev.slice(-16), doneKey]))
    }
    if (key === 'welcome') {
      onWelcomeEndRef.current?.()
      return
    }
    if (key === 'andarWin' || key === 'baharWin') setWinHold(null)
  }

  const layerClass = (key) => {
    if (key === mode) {
      return `dealer-video-layer is-active${transition.visible === key ? ' is-visible' : ''}`
    }
    if (key === transition.outgoing || key === transition.visible) {
      return 'dealer-video-layer is-outgoing'
    }
    return 'dealer-video-layer'
  }

  return (
    <div className="dealer-video-frame" data-dealer-mode={mode} role="region" aria-label={VIDEO_LABEL[mode]}>
      {MODES.map((key) => (
        <video
          key={key}
          ref={(node) => {
            if (node) videoRefs.current[key] = node
          }}
          src={dealerVideoSrc(key, baseUrl)}
          className={layerClass(key)}
          muted={key === 'idle' || !sfxOn}
          loop={shouldLoopDealerVideo(key)}
          playsInline
          preload="auto"
          aria-hidden={mode !== key}
          onPlay={() => handlePlay(key)}
          onEnded={() => handleDone(key)}
          onError={() => handleDone(key)}
        />
      ))}
    </div>
  )
}
