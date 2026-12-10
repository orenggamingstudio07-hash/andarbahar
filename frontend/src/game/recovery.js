const KEY = 'andar-bahar-live-round'

function read(storage) {
  const raw = storage.getItem(KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    storage.removeItem(KEY)
    return null
  }
}

function write(storage, round) {
  storage.setItem(KEY, JSON.stringify(round))
}

export function rememberDebit(storage, gid, roundId, amount) {
  const current = read(storage)
  const same = current && current.gid === gid && current.roundId === roundId && !current.winTranId
  const debits = same ? current.debits : []
  debits.push(Number(amount))
  write(storage, {
    gid,
    roundId,
    debits,
    refundTranId: same ? current.refundTranId : `${gid}-${roundId}-refund`,
    winTranId: null,
    winAmount: 0,
  })
}

export function rememberWin(storage, gid, roundId, amount) {
  write(storage, {
    gid,
    roundId,
    debits: [],
    refundTranId: null,
    winTranId: `${gid}-${roundId}-win`,
    winAmount: Number(amount),
  })
}

export function clearLiveRound(storage) {
  storage.removeItem(KEY)
}

export function pendingLiveRound(storage) {
  return read(storage)
}
