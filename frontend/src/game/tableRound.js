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
