import { io } from 'socket.io-client'
import { createBetQueue } from './betQueue.js'

export function socketUrl() {
  const configured = import.meta.env.VITE_SOCKET_URL
  if (configured) return String(configured).replace(/\/$/, '')
  const api = import.meta.env.VITE_API_BASE_URL || ''
  return String(api).replace(':8080', ':9092').replace(/\/$/, '')
}

export function connectBetSocket({ url, token, onAccepted, onRefused }) {
  const socket = io(url, {
    reconnection: true,
    transports: ['websocket', 'polling'],
    query: { token },
  })
  let roundId = null

  const queue = createBetQueue({
    storage: sessionStorage,
    emit(bet, done) {
      if (!socket.connected) return false
      socket.timeout(8000).emit('bet:place', bet, (err, ack) => {
        if (err) done(null)
        else done(ack)
      })
      return true
    },
    onAccepted,
    onRefused,
  })

  function sync() {
    if (!socket.connected || !roundId) return
    socket.timeout(8000).emit('bet:sync', { roundId }, (err, ack) => {
      if (!err && ack?.ok && Array.isArray(ack.bets)) queue.acceptSynced(ack.bets)
      queue.flush()
    })
  }

  socket.on('connect', sync)

  return {
    place(bet) {
      queue.place(bet)
    },
    watch(nextRoundId) {
      roundId = nextRoundId
      sync()
    },
    clear(nextRoundId) {
      queue.drop(nextRoundId)
      return new Promise((resolve) => {
        if (!socket.connected) {
          resolve(false)
          return
        }
        socket.timeout(8000).emit('bet:clear', { roundId: nextRoundId }, (err, ack) => {
          resolve(!err && ack?.ok === true)
        })
      })
    },
    close() {
      queue.close()
      socket.close()
    },
  }
}
