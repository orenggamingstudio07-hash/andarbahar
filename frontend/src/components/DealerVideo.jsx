import { useEffect, useRef, useState } from 'react'
import { VolumeX } from 'lucide-react'
import {
  DEALER_VIDEO_FILES,
  dealerVideoSrc,
  hasDealerVoice,
  resolveDealerPlayback,
  shouldLoopDealerVideo,
} from '../game/dealerVideo.js'
import './DealerVideo.css'

const MODES = Object.keys(DEALER_VIDEO_FILES)
const DISSOLVE_MS = 650
const AUDIO_FADE_MS = 280
const DRIFT_THRESHOLD_SEC = 0.65

const VIDEO_LABEL = {
  welcome: 'Dealer welcoming players to the round',
  idle: 'Dealer waiting for the next announcement',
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

function clampOffset(video, offsetSec) {
  const raw = Math.max(0, Number(offsetSec) || 0)
  const dur = video.duration
  if (Number.isFinite(dur) && dur > 0.1) return Math.min(raw, dur - 0.05)
  return raw
}

function seekVideoSafely(video, offsetSec) {
  const apply = () => {
    const target = clampOffset(video, offsetSec)
    if (Math.abs(video.currentTime - target) > 0.12) {
      try {
        video.currentTime = target
      } catch {
        // Ignore seek errors on unbuffered streams
      }
    }
  }
  if (video.readyState >= 1) {
    apply()
    return () => {}
  }
  const onMeta = () => apply()
  video.addEventListener('loadedmetadata', onMeta, { once: true })
  return () => video.removeEventListener('loadedmetadata', onMeta)
}

export default function DealerVideo({
  round = null,
  getServerNow,
  sfxOn = true,
}) {
  const videoRefs = useRef({})
  const audioActive = useRef(false)
  const audioUnlocked = useRef(false)
  const roundRef = useRef(round)
  const getNowRef = useRef(getServerNow)
  const sfxOnRef = useRef(sfxOn)
  const shownModeRef = useRef(null)
  const modeRef = useRef('idle')

  const [mode, setMode] = useState(() => {
    const now = typeof getServerNow === 'function' ? getServerNow() : Date.now()
    return resolveDealerPlayback(round, now).mode
  })
  const [soundBlocked, setSoundBlocked] = useState(false)
  const [transition, setTransition] = useState(() => ({
    outgoing: null,
    visible: mode,
  }))

  useEffect(() => {
    roundRef.current = round
  }, [round])

  useEffect(() => {
    getNowRef.current = getServerNow
  }, [getServerNow])

  useEffect(() => {
    sfxOnRef.current = sfxOn
  }, [sfxOn])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])

  const getPlayback = () => {
    const now = typeof getNowRef.current === 'function' ? getNowRef.current() : Date.now()
    return resolveDealerPlayback(roundRef.current, now)
  }

  // Continuously align the active video mode (and catch background-tab / late-join drift) to the shared server clock.
  useEffect(() => {
    const syncClock = () => {
      const next = getPlayback()
      if (next.mode !== modeRef.current) {
        modeRef.current = next.mode
        setMode(next.mode)
        return
      }
      const el = videoRefs.current[next.mode]
      if (!el || el.readyState < 1 || el.paused) return
      const target = clampOffset(el, next.offsetSec)
      if (Math.abs(el.currentTime - target) > DRIFT_THRESHOLD_SEC) {
        try {
          el.currentTime = target
        } catch {
          // Ignore transient seek failures
        }
      }
    }

    syncClock()
    const timer = window.setInterval(syncClock, 250)
    document.addEventListener('visibilitychange', syncClock)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', syncClock)
    }
  }, [round?.roundId, round?.status, round?.animationEndsAt])

  // One-time global user-gesture unlock for mobile Safari/Chrome: primes every voiced video element for the session.
  useEffect(() => {
    const unlockMedia = () => {
      if (audioUnlocked.current || !sfxOnRef.current) return
      audioUnlocked.current = true
      setSoundBlocked(false)

      const activeKey = modeRef.current
      MODES.forEach((key) => {
        const el = videoRefs.current[key]
        if (!el || !hasDealerVoice(key)) return
        if (key === activeKey) {
          el.muted = false
          el.volume = 1
          if (el.paused) {
            const target = getPlayback()
            seekVideoSafely(el, target.offsetSec)
            el.play().catch(() => {})
          }
          if (!audioActive.current) {
            audioActive.current = true
            window.dispatchEvent(new Event('andar-bahar-dealer-audio-start'))
          }
        } else {
          // Prime inactive voiced videos unmuted at volume=0 inside the user gesture so future rounds autoplay with sound on mobile.
          el.volume = 0
          el.muted = false
          const p = el.play()
          if (p && typeof p.then === 'function') {
            p.then(() => {
              if (modeRef.current !== key) {
                el.pause()
                el.volume = 1
                try {
                  el.currentTime = 0
                } catch {
                  // Ignore
                }
              }
            }).catch(() => {
              el.muted = true
              el.volume = 1
            })
          } else {
            el.pause()
            el.volume = 1
          }
        }
      })

      window.removeEventListener('touchend', unlockMedia)
      window.removeEventListener('pointerdown', unlockMedia)
      window.removeEventListener('click', unlockMedia)
      window.removeEventListener('keydown', unlockMedia)
    }

    window.addEventListener('touchend', unlockMedia, { passive: true })
    window.addEventListener('pointerdown', unlockMedia, { passive: true })
    window.addEventListener('click', unlockMedia, { passive: true })
    window.addEventListener('keydown', unlockMedia)
    return () => {
      window.removeEventListener('touchend', unlockMedia)
      window.removeEventListener('pointerdown', unlockMedia)
      window.removeEventListener('click', unlockMedia)
      window.removeEventListener('keydown', unlockMedia)
    }
  }, [])

  // Handle seamless zero-dip dissolve & exact server-offset seek whenever mode changes.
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
    let cleanupTimer = 0
    let revealFrame = 0
    let cancelSeek = () => {}

    MODES.forEach((key) => {
      const el = videoRefs.current[key]
      if (!el || key === mode || key === outgoingMode) return
      el.pause()
      if (key !== 'idle' && el.currentTime > 0.05) {
        try {
          el.currentTime = 0
        } catch {
          // Ignore
        }
      }
    })

    if (!activeVideo) {
      emitAudio(false)
      return undefined
    }

    const playback = getPlayback()
    const voiced = hasDealerVoice(mode)
    const loop = shouldLoopDealerVideo(mode)
    activeVideo.loop = loop
    cancelSeek = seekVideoSafely(activeVideo, playback.offsetSec)

    const wantSound = voiced && sfxOnRef.current
    activeVideo.muted = !wantSound
    if (!wantSound) activeVideo.volume = 1

    const revealAndFinishDissolve = () => {
      if (cancelled) return
      if (!outgoingMode) {
        shownModeRef.current = mode
        setTransition({ outgoing: null, visible: mode })
        return
      }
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
              if (outgoingMode !== 'idle') {
                try {
                  outEl.currentTime = 0
                } catch {
                  // Ignore
                }
              }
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
          if (wantSound) setSoundBlocked(false)
          startAudioFade()
          emitAudio(!activeVideo.muted && voiced)
          revealAndFinishDissolve()
        })
        .catch(() => {
          if (cancelled) return
          if (!activeVideo.muted) {
            // Mobile autoplay with sound was blocked: play muted in sync and prompt user for one tap.
            activeVideo.muted = true
            setSoundBlocked(true)
            emitAudio(false)
            activeVideo.play()
              .then(() => {
                if (!cancelled) revealAndFinishDissolve()
              })
              .catch(() => {})
          }
        })
    }

    tryPlay()

    return () => {
      cancelled = true
      cancelSeek()
      cancelAnimationFrame(revealFrame)
      window.clearTimeout(cleanupTimer)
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
    if (sfxOn) {
      activeVideo.volume = 1
      if (activeVideo.paused) activeVideo.play().catch(() => setSoundBlocked(true))
    }
    const nowActive = sfxOn && !activeVideo.paused && !activeVideo.muted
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

  const layerClass = (key) => {
    if (key === mode) {
      return `dealer-video-layer is-active${transition.visible === key ? ' is-visible' : ''}`
    }
    if (key === transition.outgoing || key === transition.visible) {
      return 'dealer-video-layer is-outgoing'
    }
    return 'dealer-video-layer'
  }

  const baseUrl = import.meta.env.BASE_URL || '/'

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
        />
      ))}
      {soundBlocked && sfxOn ? (
        <button type="button" className="dealer-sound-pill" aria-label="Tap to turn on sound">
          <VolumeX aria-hidden="true" size={14} />
          <span>Tap for sound</span>
        </button>
      ) : null}
    </div>
  )
}
