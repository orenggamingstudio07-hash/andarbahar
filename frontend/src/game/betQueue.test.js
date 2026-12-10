import assert from 'node:assert/strict'
import test from 'node:test'
import { createBetQueue } from './betQueue.js'

function memory() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

test('a bet stays queued until the same id is accepted', () => {
  const store = memory()
  const sent = []
  let online = false
  const accepted = []
  const queue = createBetQueue({
    storage: store,
    emit(bet, done) {
      sent.push(bet.tranId)
      if (!online) return false
      done({ ok: true, tranId: bet.tranId, spotId: bet.spotId, amount: bet.amount, roundId: bet.roundId })
      return true
    },
    onAccepted: (ack) => accepted.push(ack.tranId),
  })

  queue.place({ tranId: 'bet-1', roundId: 'ROUND1', spotId: 'andar', amount: 10 })
  assert.deepEqual(sent, ['bet-1'])
  assert.deepEqual(accepted, [])
  assert.equal(JSON.parse(store.getItem('andar-bahar-bet-queue')).length, 1)

  online = true
  queue.flush()
  assert.deepEqual(accepted, ['bet-1'])
  assert.equal(store.getItem('andar-bahar-bet-queue'), '[]')

  queue.flush()
  assert.deepEqual(accepted, ['bet-1'])
  queue.close()
})

test('a refused bet leaves the queue and is not added', () => {
  const store = memory()
  const refused = []
  const queue = createBetQueue({
    storage: store,
    emit(bet, done) {
      done({ ok: false, retryable: false, message: 'insufficient balance' })
      return true
    },
    onRefused: (ack) => refused.push(ack.message),
  })

  queue.place({ tranId: 'bet-2', roundId: 'ROUND1', spotId: 'bahar', amount: 10 })

  assert.deepEqual(refused, ['insufficient balance'])
  assert.equal(store.getItem('andar-bahar-bet-queue'), '[]')
  queue.close()
})
