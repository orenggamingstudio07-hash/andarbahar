const KEY = 'andar-bahar-bet-queue'

function read(storage) {
  const raw = storage.getItem(KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    storage.removeItem(KEY)
    return []
  }
}

function write(storage, queue) {
  storage.setItem(KEY, JSON.stringify(queue))
}

export function createBetQueue({ storage, emit, onAccepted, onRefused }) {
  const applied = new Set()
  const dropped = new Set()
  const inFlight = new Set()
  const timers = new Set()

  function remove(tranId) {
    write(storage, read(storage).filter((bet) => bet.tranId !== tranId))
  }

  function later(bet) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      if (read(storage).some((item) => item.tranId === bet.tranId)) send(bet)
    }, 1000)
    timers.add(timer)
  }

  function send(bet) {
    if (inFlight.has(bet.tranId)) return
    inFlight.add(bet.tranId)
    const started = emit(bet, (ack) => {
      inFlight.delete(bet.tranId)
      if (dropped.has(bet.tranId)) {
        remove(bet.tranId)
        return
      }
      if (!ack || ack.retryable) {
        later(bet)
        return
      }
      remove(bet.tranId)
      if (!ack.ok) {
        onRefused?.(ack, bet)
        return
      }
      if (applied.has(bet.tranId)) return
      applied.add(bet.tranId)
      onAccepted?.(ack)
    }) === true
    if (!started) inFlight.delete(bet.tranId)
  }

  return {
    place(bet) {
      const queue = read(storage)
      if (!queue.some((item) => item.tranId === bet.tranId)) {
        queue.push(bet)
        write(storage, queue)
      }
      send(bet)
    },
    flush() {
      read(storage).forEach(send)
    },
    drop(roundId) {
      const kept = []
      for (const bet of read(storage)) {
        if (bet.roundId === roundId && !inFlight.has(bet.tranId)) dropped.add(bet.tranId)
        else kept.push(bet)
      }
      write(storage, kept)
    },
    acceptSynced(bets) {
      for (const bet of bets) {
        remove(bet.tranId)
        if (applied.has(bet.tranId)) continue
        applied.add(bet.tranId)
        onAccepted?.(bet)
      }
    },
    close() {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    },
  }
}
