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
