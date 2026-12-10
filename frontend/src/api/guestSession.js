import { missingLaunchFields, readLaunchParams, storedLaunchSearch } from '../game/launch.js'

const SESSION_KEY = 'andar-bahar-guest'

let pendingSession = null

function apiBaseUrl() {
  return (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
}

export function fetchPlayMode() {
  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))
  return fetch(`${baseUrl}/api/mode`, { headers: { Accept: 'application/json' } }).then(async (response) => {
    if (!response.ok) throw new Error('Play mode was not loaded')
    return response.json()
  })
}

export function startLiveSession(launch) {
  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))

  return fetch(`${baseUrl}/api/sessions/live`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(launch),
  }).then(async (response) => {
    if (!response.ok) throw new Error('Live session was not created')
    const session = await response.json()
    return { ...session, token: launch.token }
  })
}

function walletError(response, body) {
  const code = String(body.code || '')
  const error = new Error(body.message || 'The bet was refused')
  error.status = response.status
  error.code = code
  error.refused = response.status === 400 || body.status === false
  error.retryable = !error.refused && (response.status === 502 || response.status === 504 || code.includes('0020') || code.includes('0021'))
  error.sessionClosed = response.status === 409 || code.includes('0011') || code.includes('0012') || code.includes('0013')
  return error
}

export async function transferLive(token, transfer) {
  const baseUrl = apiBaseUrl()
  if (!baseUrl) throw new Error('Backend URL is not configured')

  let last
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/wallet/transfers`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(transfer),
    })
    const body = await response.json().catch(() => ({}))
    if (response.ok && body.status !== false) return body
    last = walletError(response, body)
    if (!last.retryable) throw last
  }
  throw last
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

let pendingCurrent = null

export function currentPlayerToken() {
  const fromPage = readLaunchParams(typeof window === 'undefined' ? '' : window.location.search)
  if (!missingLaunchFields(fromPage).length) return fromPage.token
  const guest = readStoredSession()?.token
  if (guest) return guest
  const stored = readLaunchParams(storedLaunchSearch())
  if (stored.token) return stored.token
  return ''
}

export function fetchRoundHistory(token) {
  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))
  return fetch(`${baseUrl}/api/rounds/history`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  }).then(async (response) => {
    if (!response.ok) throw new Error('History was not loaded')
    return response.json()
  })
}

export function fetchCurrentRound(token) {
  if (pendingCurrent) return pendingCurrent

  const baseUrl = apiBaseUrl()
  if (!baseUrl) return Promise.reject(new Error('Backend URL is not configured'))

  pendingCurrent = fetch(`${baseUrl}/api/rounds/current`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
    .then(async (response) => {
      if (!response.ok) throw new Error('Round was not created')
      return response.json()
    })
    .finally(() => {
      pendingCurrent = null
    })

  return pendingCurrent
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
      if (!response.ok) throw new Error('Round was not created')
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
      if (!response.ok) throw new Error('Round was not dealt')
      return response.json()
    })
    .finally(() => {
      pendingDeal = null
      pendingDealKey = null
    })

  return pendingDeal
}
