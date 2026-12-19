export const DEALER_VIDEO_FILES = {
  welcome: 'videos/welcome.mp4',
  idle: 'videos/dealer-idle.mp4',
  andarWin: 'videos/andar-wins.mp4',
  baharWin: 'videos/bahar-wins.mp4',
}

export const DEALER_AUDIO_FILES = {
  welcome: 'audio/welcome.mp3',
  andarWin: 'audio/andar-wins.mp3',
  baharWin: 'audio/bahar-wins.mp3',
}

export const DEALER_VIDEO_DURATION_MS = {
  welcome: 8000,
  idle: 8042,
  andarWin: 8042,
  baharWin: 8042,
}

// GuestRound.openTable sets bettingOpensAt = createdAt + 3000ms.
export const ROUND_PREVIEW_MS = 3000

export function dealerVideoSrc(mode, baseUrl = '/') {
  const file = DEALER_VIDEO_FILES[mode] || DEALER_VIDEO_FILES.idle
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${prefix}${file}`
}

export function dealerAudioSrc(mode, baseUrl = '/') {
  const file = DEALER_AUDIO_FILES[mode]
  if (!file) return null
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${prefix}${file}`
}

export function winModeForSide(winner) {
  if (winner === 'ANDAR') return 'andarWin'
  if (winner === 'BAHAR') return 'baharWin'
  return null
}

export function shouldLoopDealerVideo(mode) {
  return mode === 'idle'
}

export function hasDealerVoice(mode) {
  return mode !== 'idle'
}

function idleOffsetSec(serverNow) {
  const ms = DEALER_VIDEO_DURATION_MS.idle
  const safeNow = Number.isFinite(serverNow) ? serverNow : Date.now()
  return (((safeNow % ms) + ms) % ms) / 1000
}

/**
 * Resolves the exact synchronized dealer video and playback offset (in seconds)
 * from the shared server round clock, so every player (new or existing) sees the
 * same video at the same timestamp in every round.
 */
export function resolveDealerPlayback(round, serverNow) {
  if (!round || !Number.isFinite(serverNow)) {
    return {
      mode: 'idle',
      key: 'idle',
      offsetSec: idleOffsetSec(serverNow),
      durationSec: DEALER_VIDEO_DURATION_MS.idle / 1000,
    }
  }

  // 1. Winner video window: [animationEndsAt, animationEndsAt + videoDuration)
  if (round.status === 'FINISHED' && round.winner && round.animationEndsAt) {
    const winMode = winModeForSide(round.winner)
    const winStartMs = Date.parse(round.animationEndsAt)
    if (winMode && Number.isFinite(winStartMs)) {
      const durationMs = DEALER_VIDEO_DURATION_MS[winMode]
      const elapsed = serverNow - winStartMs
      if (elapsed >= 0 && elapsed < durationMs) {
        return {
          mode: winMode,
          key: `${round.roundId}:${winMode}`,
          offsetSec: elapsed / 1000,
          durationSec: durationMs / 1000,
        }
      }
    }
  }

  // 2. New-round welcome video window: [roundStart, roundStart + 8000ms)
  if (round.bettingOpensAt) {
    const openMs = Date.parse(round.bettingOpensAt)
    if (Number.isFinite(openMs)) {
      const welcomeStartMs = openMs - ROUND_PREVIEW_MS
      const durationMs = DEALER_VIDEO_DURATION_MS.welcome
      const elapsed = serverNow - welcomeStartMs
      if (elapsed >= 0 && elapsed < durationMs) {
        return {
          mode: 'welcome',
          key: `${round.roundId}:welcome`,
          offsetSec: elapsed / 1000,
          durationSec: durationMs / 1000,
        }
      }
    }
  }

  // 3. Shared looping idle video for the rest of the round / waiting period
  return {
    mode: 'idle',
    key: 'idle',
    offsetSec: idleOffsetSec(serverNow),
    durationSec: DEALER_VIDEO_DURATION_MS.idle / 1000,
  }
}
