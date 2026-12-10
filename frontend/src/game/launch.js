const LAUNCH_KEY = 'andar-bahar-launch'

const REQUIRED = [
  ['token', 'token'],
  ['partnerCode', 'partner_code'],
  ['gid', 'gid'],
  ['gameCode', 'game_code'],
  ['username', 'username'],
]

export function readLaunchParams(search = '') {
  const params = new URLSearchParams(search)
  return {
    token: params.get('token'),
    partnerCode: params.get('partner_code'),
    gid: params.get('gid'),
    gameCode: params.get('game_code'),
    username: params.get('username'),
    userId: params.get('user_id'),
    currency: params.get('currency') || 'INR',
    lang: params.get('lang') || 'en',
    extsess: params.get('extsess'),
    closeUrl: params.get('close_url'),
  }
}

export function missingLaunchFields(launch) {
  return REQUIRED.filter(([key]) => !launch?.[key] || !String(launch[key]).trim()).map(([, name]) => name)
}

export function rememberLaunchSearch(search, storage = sessionStorage) {
  const value = String(search || '')
  if (missingLaunchFields(readLaunchParams(value)).length) return
  storage.setItem(LAUNCH_KEY, value.startsWith('?') ? value : `?${value}`)
}

export function storedLaunchSearch(storage = sessionStorage) {
  return storage.getItem(LAUNCH_KEY) || ''
}

export function tableSearch(storage = sessionStorage) {
  const current = typeof window === 'undefined' ? '' : window.location.search
  if (!missingLaunchFields(readLaunchParams(current)).length) return current
  return storedLaunchSearch(storage)
}
