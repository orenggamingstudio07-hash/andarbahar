export const DEALER_VIDEO_FILES = {
  welcome: 'videos/welcome.mp4',
  idle: 'videos/dealer-idle.mp4',
  andarWin: 'videos/andar-wins.mp4',
  baharWin: 'videos/bahar-wins.mp4',
}

export function dealerVideoSrc(mode, baseUrl = '/') {
  const file = DEALER_VIDEO_FILES[mode] || DEALER_VIDEO_FILES.idle
  const prefix = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  return `${prefix}${file}`
}

export function winModeForSide(winner) {
  if (winner === 'ANDAR') return 'andarWin'
  if (winner === 'BAHAR') return 'baharWin'
  return null
}

export function dealerClipKey(mode, roundId, winner = null) {
  if (!roundId) return null
  if (mode === 'andarWin' || mode === 'baharWin') return winner ? `${roundId}:${winner}` : null
  if (mode === 'welcome') return `${roundId}:welcome`
  return null
}

export function dealerVideoMode({
  welcomePending = false,
  activeWinMode = null,
  phase = 'preview',
  winner = null,
  roundId = null,
  doneKeys = [],
} = {}) {
  const isDone = (mode, side = null) => {
    const key = dealerClipKey(mode, roundId, side)
    return Boolean(key && doneKeys.includes(key))
  }

  if (welcomePending) return 'welcome'
  if (activeWinMode === 'andarWin' || activeWinMode === 'baharWin') return activeWinMode
  if (phase === 'result') {
    const winMode = winModeForSide(winner)
    if (winMode && !isDone(winMode, winner)) return winMode
  }
  if ((phase === 'preview' || phase === 'betting') && roundId && !isDone('welcome')) return 'welcome'
  return 'idle'
}

export function shouldLoopDealerVideo(mode) {
  return mode === 'idle'
}

export function hasDealerVoice(mode) {
  return mode !== 'idle'
}
