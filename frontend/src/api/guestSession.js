const SESSION_KEY = 'andar-bahar-guest'

let pendingSession = null

function apiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
}

export function formatInr(amount) {
  const formatted = Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `₹ ${formatted}`
}

function readStoredSession() {
  const raw = sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    sessionStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function rememberSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function startGuestSession() {
  const stored = readStoredSession()
  if (stored?.token && stored.player && stored.wallet) return Promise.resolve(stored)
  if (pendingSession) return pendingSession

  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))

  pendingSession = fetch(`${baseUrl}/api/sessions/guest`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('Guest session was not created')
      const session = await response.json()
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
      return session
    })
    .finally(() => {
      pendingSession = null
    })

  return pendingSession
}

let pendingRound = null
let pendingRoundToken = null

export function startGuestRound(token) {
  if (pendingRound && pendingRoundToken === token) return pendingRound

  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))

  pendingRoundToken = token
  pendingRound = fetch(`${baseUrl}/api/rounds/guest`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('Guest round was not created')
      return response.json()
    })
    .finally(() => {
      pendingRound = null
      pendingRoundToken = null
    })

  return pendingRound
}

let pendingDeal = null
let pendingDealKey = null

export function dealGuestRound(token, roundId) {
  const key = `${roundId}`
  if (pendingDeal && pendingDealKey === key) return pendingDeal

  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))

  pendingDealKey = key
  pendingDeal = fetch(`${baseUrl}/api/rounds/${encodeURIComponent(roundId)}/deal`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('Guest round was not dealt')
      return response.json()
    })
    .finally(() => {
      pendingDeal = null
      pendingDealKey = null
    })

  return pendingDeal
}
