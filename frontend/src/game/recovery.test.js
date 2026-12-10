import assert from 'node:assert/strict'
import test from 'node:test'
import { clearLiveRound, pendingLiveRound, rememberDebit, rememberWin } from './recovery.js'

function memory() {
  const data = new Map()
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
  }
}

test('an aborted debit keeps one refund id', () => {
  const store = memory()
  rememberDebit(store, '1001', 'rnd8841', 10)
  rememberDebit(store, '1001', 'rnd8841', 20)

  assert.deepEqual(pendingLiveRound(store), {
    gid: '1001',
    roundId: 'rnd8841',
    debits: [10, 20],
    refundTranId: '1001-rnd8841-refund',
    winTranId: null,
    winAmount: 0,
  })
})

test('a late win replaces the debit so it is not refunded', () => {
  const store = memory()
  rememberDebit(store, '1001', 'rnd8841', 10)
  rememberWin(store, '1001', 'rnd8841', 25)

  const pending = pendingLiveRound(store)
  assert.equal(pending.winTranId, '1001-rnd8841-win')
  assert.equal(pending.winAmount, 25)
  assert.deepEqual(pending.debits, [])
  clearLiveRound(store)
  assert.equal(pendingLiveRound(store), null)
})
