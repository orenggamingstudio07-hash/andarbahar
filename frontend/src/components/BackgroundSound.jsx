import { useEffect, useRef } from 'react'
import andarWins from '../assets/andar_wins.wav'
import background from '../assets/background.mp3'
import baharWins from '../assets/bahar_wins.wav'
import placeYourBet from '../assets/betting_is_started.wav'
import bettingClosed from '../assets/betting_is_closed.wav'

export const BETTING_WINDOW_MS = 25000
export const WIN_SOUND_DELAY_MS = 800
export const NEXT_ROUND_DELAY_MS = 5000
const MUSIC_VOLUME = 0.45
const DUCKED_VOLUME = 0.18

const WIN_CLIPS = {
  ANDAR: andarWins,
  BAHAR: baharWins,
}

export default function BackgroundSound({ musicOn = true, sfxOn = true, bettingStartVoiceEnabled = true, bettingClosedVoiceEnabled = true, winVoiceEnabled = true, roundId, bettingId, closesAt = null, winner, onBettingStarted, onBettingClosed, onWinSoundEnded }) {
  const musicRef = useRef(null)
  const voiceRef = useRef(null)
  const onStartedRef = useRef(onBettingStarted)
  const onClosedRef = useRef(onBettingClosed)
  const onWinEndedRef = useRef(onWinSoundEnded)
  const openRoundRef = useRef(null)
  const playVoiceRef = useRef(null)
  const seenRoundRef = useRef(null)
  const heardWinRef = useRef(null)
  const musicOnRef = useRef(musicOn)
  const sfxOnRef = useRef(sfxOn)
  const bettingStartVoiceEnabledRef = useRef(bettingStartVoiceEnabled)
  const bettingClosedVoiceEnabledRef = useRef(bettingClosedVoiceEnabled)
  const closesAtRef = useRef(closesAt)
  musicOnRef.current = musicOn
  sfxOnRef.current = sfxOn
  bettingStartVoiceEnabledRef.current = bettingStartVoiceEnabled
  bettingClosedVoiceEnabledRef.current = bettingClosedVoiceEnabled
  closesAtRef.current = closesAt

  useEffect(() => {
    onStartedRef.current = onBettingStarted
    onClosedRef.current = onBettingClosed
    onWinEndedRef.current = onWinSoundEnded
  }, [onBettingStarted, onBettingClosed, onWinSoundEnded])

  useEffect(() => {
    const music = musicRef.current
    const voice = voiceRef.current
    if (!music || !voice) return undefined

    let cancelled = false
    let timer = 0
    let winClip = false

    music.loop = true
    music.volume = MUSIC_VOLUME

    const duck = () => {
      music.volume = DUCKED_VOLUME
    }

    const restore = () => {
      music.volume = MUSIC_VOLUME
      if (!winClip || cancelled) return
      winClip = false
      onWinEndedRef.current?.()
    }

    const playVoice = (src) => {
      if (!sfxOnRef.current) return
      winClip = src === andarWins || src === baharWins
      voice.src = src
      voice.currentTime = 0
      voice.volume = 1
      const playing = voice.play()
      if (playing) playing.catch(() => {})
    }

    playVoiceRef.current = playVoice

    const closeBetting = () => {
      if (cancelled) return
      if (bettingClosedVoiceEnabledRef.current) playVoice(bettingClosed)
      onClosedRef.current?.()
    }

    const beginWindow = (closeInMs) => {
      if (cancelled) return
      window.clearTimeout(timer)
      const wait = Number.isFinite(closeInMs) ? closeInMs : BETTING_WINDOW_MS
      if (wait <= 0) {
        closeBetting()
        return
      }
      if (bettingStartVoiceEnabledRef.current) playVoice(placeYourBet)
      onStartedRef.current?.()
      timer = window.setTimeout(closeBetting, wait)
    }

    openRoundRef.current = (closeInMs) => {
      if (cancelled) return
      beginWindow(closeInMs)
    }

    const startMusic = () => {
      if (!musicOnRef.current) return
      const playing = music.play()
      if (playing) playing.catch(() => {})
    }

    const resume = () => {
      if (music.paused) startMusic()
    }

    const spinStart = () => {
      if (musicOnRef.current) music.volume = DUCKED_VOLUME
    }
    const spinEnd = () => {
      if (!musicOnRef.current || !voice.paused) return
      music.volume = MUSIC_VOLUME
    }

    voice.addEventListener('play', duck)
    voice.addEventListener('ended', restore)
    window.addEventListener('andar-bahar-spin-start', spinStart)
    window.addEventListener('andar-bahar-spin-end', spinEnd)
    window.addEventListener('andar-bahar-dealer-audio-start', spinStart)
    window.addEventListener('andar-bahar-dealer-audio-end', spinEnd)
    startMusic()
    window.addEventListener('touchend', resume, { passive: true })
    window.addEventListener('pointerdown', resume, { passive: true })
    window.addEventListener('click', resume, { passive: true })
    window.addEventListener('keydown', resume)

    return () => {
      cancelled = true
      openRoundRef.current = null
      playVoiceRef.current = null
      window.clearTimeout(timer)
      window.removeEventListener('touchend', resume)
      window.removeEventListener('pointerdown', resume)
      window.removeEventListener('click', resume)
      window.removeEventListener('keydown', resume)
      window.removeEventListener('andar-bahar-spin-start', spinStart)
      window.removeEventListener('andar-bahar-spin-end', spinEnd)
      window.removeEventListener('andar-bahar-dealer-audio-start', spinStart)
      window.removeEventListener('andar-bahar-dealer-audio-end', spinEnd)
      voice.removeEventListener('play', duck)
      voice.removeEventListener('ended', restore)
      music.pause()
      voice.pause()
    }
  }, [])

  useEffect(() => {
    const music = musicRef.current
    if (!music) return undefined
    if (!musicOn) {
      music.pause()
      return undefined
    }
    const playing = music.play()
    if (playing) playing.catch(() => {})
    return undefined
  }, [musicOn])

  useEffect(() => {
    if (!bettingId) return undefined
    seenRoundRef.current = bettingId
    const wait = Number.isFinite(closesAtRef.current) ? closesAtRef.current - Date.now() : BETTING_WINDOW_MS
    openRoundRef.current?.(wait)
    return () => {
      if (seenRoundRef.current === bettingId) seenRoundRef.current = null
    }
  }, [bettingId])

  useEffect(() => {
    if (!winVoiceEnabled) return undefined
    const clip = WIN_CLIPS[winner]
    if (!clip) return undefined
    const key = `${roundId}:${winner}`
    if (heardWinRef.current === key) return undefined
    const timer = window.setTimeout(() => {
      heardWinRef.current = key
      playVoiceRef.current?.(clip)
    }, WIN_SOUND_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [winner, roundId, winVoiceEnabled])

  return (
    <>
      <audio ref={musicRef} src={background} loop preload="auto" />
      <audio ref={voiceRef} preload="auto" />
    </>
  )
}
