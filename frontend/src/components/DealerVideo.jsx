import { useEffect, useRef, useState } from 'react'
import { VolumeX } from 'lucide-react'
import {
  DEALER_VIDEO_FILES,
  dealerAudioSrc,
  dealerVideoSrc,
  hasDealerVoice,
  resolveDealerPlayback,
  shouldLoopDealerVideo,
} from '../game/dealerVideo.js'
import './DealerVideo.css'

const MODES = Object.keys(DEALER_VIDEO_FILES)
const DISSOLVE_MS = 650
const AUDIO_FADE_MS = 220
const DRIFT_THRESHOLD_SEC = 0.65
const AUDIO_DRIFT_THRESHOLD_SEC = 0.35

const VIDEO_LABEL = {
  welcome: 'Dealer welcoming players to the round',
  idle: 'Dealer waiting for the next announcement',
  andarWin: 'Andar wins',
  baharWin: 'Bahar wins',
}

function fadeAudioVolume(audio, durationMs, isCancelled) {
  const start = performance.now()
  audio.volume = 0
  const tick = (now) => {
    if (isCancelled()) return
    const t = Math.min(1, (now - start) / Math.max(1, durationMs))
    audio.volume = t * t * (3 - 2 * t)
    if (t < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

function clampOffset(media, offsetSec) {
  const raw = Math.max(0, Number(offsetSec) || 0)
  const dur = media.duration
  if (Number.isFinite(dur) && dur > 0.1) return Math.min(raw, dur - 0.05)
  return raw
}

function seekMediaSafely(media, offsetSec) {
  const apply = () => {
    const target = clampOffset(media, offsetSec)
    if (Math.abs(media.currentTime - target) > 0.12) {
      try {
        media.currentTime = target
      } catch {
        // Ignore seek errors before media buffers
      }
    }
  }
  if (media.readyState >= 1) {
    apply()
    return () => {}
  }
  const onMeta = () => apply()
  media.addEventListener('loadedmetadata', onMeta, { once: true })
  return () => media.removeEventListener('loadedmetadata', onMeta)
}

export default function DealerVideo({
  round = null,
  getServerNow,
}) {
  const videoRefs = useRef({})
  const voiceAudioRef = useRef(null)
  const audioActive = useRef(false)
  const roundRef = useRef(round)
  const getNowRef = useRef(getServerNow)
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
    modeRef.current = mode
  }, [mode])

  const getPlayback = () => {
    const now = typeof getNowRef.current === 'function' ? getNowRef.current() : Date.now()
    return resolveDealerPlayback(roundRef.current, now)
  }

  const baseUrl = import.meta.env.BASE_URL || '/'

  // Keep active video mode and dedicated unmuted voice <audio> locked to the shared server round clock.
  useEffect(() => {
    const syncClock = () => {
      const next = getPlayback()
      if (next.mode !== modeRef.current) {
        modeRef.current = next.mode
        setMode(next.mode)
        return
      }
      const el = videoRefs.current[next.mode]
      if (el && el.readyState >= 1 && !el.paused) {
        const target = clampOffset(el, next.offsetSec)
        if (Math.abs(el.currentTime - target) > DRIFT_THRESHOLD_SEC) {
          try {
            el.currentTime = target
          } catch {
            // Ignore transient seek failures
          }
        }
      }
      const voice = voiceAudioRef.current
      if (voice && hasDealerVoice(next.mode) && voice.readyState >= 1 && !voice.paused) {
        const target = clampOffset(voice, next.offsetSec)
        if (Math.abs(voice.currentTime - target) > AUDIO_DRIFT_THRESHOLD_SEC) {
          try {
            voice.currentTime = target
          } catch {
            // Ignore transient seek failures
          }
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

  // Unlock the single unmuted <audio> element on first user gesture so every round plays audio automatically on mobile.
  useEffect(() => {
    const unlockAudio = () => {
      const voice = voiceAudioRef.current
      if (!voice) return
      const activeMode = modeRef.current
      const src = dealerAudioSrc(activeMode, baseUrl)
      voice.muted = false
      voice.volume = 1

      if (src) {
        if (voice.dataset.mode !== activeMode) {
          voice.src = src
          voice.dataset.mode = activeMode
        }
        const target = getPlayback()
        seekMediaSafely(voice, target.offsetSec)
        voice.play()
          .then(() => {
            setSoundBlocked(false)
            if (!audioActive.current) {
              audioActive.current = true
              window.dispatchEvent(new Event('andar-bahar-dealer-audio-start'))
            }
          })
          .catch(() => {})
      } else {
        // Silently unlock the single <audio> element during idle so the next round's voice autoplays unmuted on mobile.
        const welcomeSrc = dealerAudioSrc('welcome', baseUrl)
        if (welcomeSrc) {
          voice.src = welcomeSrc
          voice.dataset.mode = 'welcome'
        }
        voice.volume = 0
        const p = voice.play()
        if (p && typeof p.then === 'function') {
          p.then(() => {
            voice.pause()
            voice.volume = 1
            try {
              voice.currentTime = 0
            } catch {
              // Ignore
            }
            setSoundBlocked(false)
          }).catch(() => {
            voice.volume = 1
          })
        } else {
          voice.pause()
          voice.volume = 1
          setSoundBlocked(false)
        }
      }

      window.removeEventListener('touchend', unlockAudio)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('click', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }

    window.addEventListener('touchend', unlockAudio, { passive: true })
    window.addEventListener('pointerdown', unlockAudio, { passive: true })
    window.addEventListener('click', unlockAudio, { passive: true })
    window.addEventListener('keydown', unlockAudio)
    return () => {
      window.removeEventListener('touchend', unlockAudio)
      window.removeEventListener('pointerdown', unlockAudio)
      window.removeEventListener('click', unlockAudio)
      window.removeEventListener('keydown', unlockAudio)
    }
  }, [baseUrl])

  // Seamless zero-dip video dissolve (videos stay muted so they never freeze on mobile) + synced unmuted <audio> playback.
  useEffect(() => {
    const emitAudio = (active) => {
      if (audioActive.current === active) return
      audioActive.current = active
      window.dispatchEvent(new Event(active ? 'andar-bahar-dealer-audio-start' : 'andar-bahar-dealer-audio-end'))
    }

    const activeVideo = videoRefs.current[mode]
    const voice = voiceAudioRef.current
    const previousMode = shownModeRef.current
    const outgoingMode = previousMode && previousMode !== mode ? previousMode : null
    let cancelled = false
    let cleanupTimer = 0
    let revealFrame = 0
    let cancelVideoSeek = () => {}
    let cancelAudioSeek = () => {}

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
    activeVideo.muted = true
    activeVideo.loop = shouldLoopDealerVideo(mode)
    cancelVideoSeek = seekMediaSafely(activeVideo, playback.offsetSec)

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

    const videoPromise = activeVideo.play()
    if (videoPromise && typeof videoPromise.then === 'function') {
      videoPromise.then(revealAndFinishDissolve).catch(revealAndFinishDissolve)
    } else {
      revealAndFinishDissolve()
    }

    // Play the extracted unmuted voice track in lockstep with the video (never muted by SFX toggle!).
    const audioUrl = dealerAudioSrc(mode, baseUrl)
    if (voice && audioUrl) {
      voice.muted = false
      if (voice.dataset.mode !== mode) {
        voice.src = audioUrl
        voice.dataset.mode = mode
      }
      cancelAudioSeek = seekMediaSafely(voice, playback.offsetSec)
      const audioPromise = voice.play()
      if (audioPromise && typeof audioPromise.then === 'function') {
        audioPromise
          .then(() => {
            if (cancelled) return
            setSoundBlocked(false)
            if (outgoingMode) fadeAudioVolume(voice, AUDIO_FADE_MS, () => cancelled)
            else voice.volume = 1
            emitAudio(true)
          })
          .catch(() => {
            if (cancelled) return
            setSoundBlocked(true)
            emitAudio(false)
          })
      } else {
        voice.volume = 1
        emitAudio(true)
      }
    } else if (voice) {
      voice.pause()
      emitAudio(false)
    }

    return () => {
      cancelled = true
      cancelVideoSeek()
      cancelAudioSeek()
      cancelAnimationFrame(revealFrame)
      window.clearTimeout(cleanupTimer)
      emitAudio(false)
    }
  }, [mode, baseUrl])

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
          muted
          loop={shouldLoopDealerVideo(key)}
          playsInline
          preload="auto"
          aria-hidden={mode !== key}
        />
      ))}
      <audio ref={voiceAudioRef} preload="auto" />
      {soundBlocked && hasDealerVoice(mode) ? (
        <button type="button" className="dealer-sound-pill" aria-label="Tap to turn on sound">
          <VolumeX aria-hidden="true" size={14} />
          <span>Tap for sound</span>
        </button>
      ) : null}
    </div>
  )
}
