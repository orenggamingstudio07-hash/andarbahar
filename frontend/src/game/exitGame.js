export function exitGame(closeUrl, target) {
  const view = target ?? window
  if (!closeUrl) {
    view.close()
    return
  }
  try {
    ;(view.top || view).location.href = closeUrl
  } catch {
    view.location.href = closeUrl
  }
}
