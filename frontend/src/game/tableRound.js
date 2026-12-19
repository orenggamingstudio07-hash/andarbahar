export const DEAL_STEP_MS = 1200

export function phaseFor(round, now) {
  if (!round?.bettingOpensAt || !round?.bettingClosesAt) return 'preview'
  if (round.status !== 'FINISHED') {
    if (now < Date.parse(round.bettingOpensAt)) return 'preview'
    if (now < Date.parse(round.bettingClosesAt)) return 'betting'
    return 'dealing'
  }
  if (now < Date.parse(round.animationEndsAt)) return 'dealing'
  if (now < Date.parse(round.resultEndsAt)) return 'result'
  return 'clear'
}

export function cardsShown(round, now) {
  if (round?.status !== 'FINISHED') return 0
  const total = (round.andar?.length || 0) + (round.bahar?.length || 0)
  const phase = phaseFor(round, now)
  if (phase === 'result') return total
  if (phase !== 'dealing') return 0
  const elapsed = now - Date.parse(round.dealtAt)
  return Math.min(total, Math.max(0, Math.floor(elapsed / DEAL_STEP_MS)))
}

export function bettingSeconds(round, now) {
  if (phaseFor(round, now) !== 'betting') return null
  const left = Math.ceil((Date.parse(round.bettingClosesAt) - now) / 1000)
  return left > 0 ? left : null
}

/**
 * Computes how many fanned cards fit horizontally inside a desktop deal slot
 * using the exact same dimensions as Card.css desktop rules (5:7 card ratio,
 * 51.8cqh height clamped to [4.1rem=65.6px, 9.45rem=151.2px], step = 34% width
 * clamped to [1.375rem=22px, 2.625rem=42px], and 10px edge padding on each side).
 */
export function desktopVisibleCards(sideWidth, playfieldHeight, edgePad = 10) {
  if (!Number.isFinite(sideWidth) || !Number.isFinite(playfieldHeight) || sideWidth <= 0) {
    return 3
  }
  const cardH = Math.max(65.6, Math.min(151.2, playfieldHeight * 0.518))
  const cardW = (cardH * 5) / 7
  const step = Math.max(22, Math.min(42, cardW * 0.34))
  const usable = sideWidth - cardW - edgePad * 2
  if (usable <= 0) return 1
  return 1 + Math.floor(usable / step)
}

/**
 * Computes how many vertically stacked cards fit inside a mobile deal slot
 * using the exact same dimensions as Card.css mobile rules (stack inset = 0.35cqw
 * each side, 5:7 card ratio, step = 3.1cqw, 2px bottom safety margin).
 */
export function mobileVisibleCards(sideHeight, sideWidth, playfieldWidth, bottomPad = 2) {
  if (
    !Number.isFinite(sideHeight)
    || !Number.isFinite(sideWidth)
    || !Number.isFinite(playfieldWidth)
    || sideHeight <= 0
    || sideWidth <= 0
    || playfieldWidth <= 0
  ) {
    return 3
  }
  const inset = playfieldWidth * 0.0035
  const cardW = Math.max(0, sideWidth - inset * 2)
  const cardH = (cardW * 7) / 5
  const step = playfieldWidth * 0.031
  if (step <= 0) return 1
  const usable = sideHeight - cardH - bottomPad
  if (usable <= 0) return 1
  return 1 + Math.floor(usable / step)
}
