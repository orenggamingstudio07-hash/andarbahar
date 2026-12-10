import assert from 'node:assert/strict'
import test from 'node:test'
import { missingLaunchFields, readLaunchParams, rememberLaunchSearch, storedLaunchSearch } from './launch.js'

test('launch params match the platform redirect', () => {
  const launch = readLaunchParams(
    '?token=abc&partner_code=ALPHA-TEST&gid=game-1&game_code=ANDAR_BAHAR&username=Asha&user_id=player-9&currency=INR&lang=en&extsess=ext-1&close_url=https%3A%2F%2Flobby.example%2Fhome',
  )

  assert.deepEqual(launch, {
    token: 'abc',
    partnerCode: 'ALPHA-TEST',
    gid: 'game-1',
    gameCode: 'ANDAR_BAHAR',
    username: 'Asha',
    userId: 'player-9',
    currency: 'INR',
    lang: 'en',
    extsess: 'ext-1',
    closeUrl: 'https://lobby.example/home',
  })
  assert.deepEqual(missingLaunchFields(launch), [])
})

test('optional launch params fall back and required ones are named', () => {
  const launch = readLaunchParams('')

  assert.equal(launch.currency, 'INR')
  assert.equal(launch.lang, 'en')
  assert.deepEqual(missingLaunchFields(launch), ['token', 'partner_code', 'gid', 'game_code', 'username'])
})

test('a launch address is kept for the return from rules', () => {
  const store = new Map()
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  }
  const search = '?token=abc&partner_code=ALPHA-TEST&gid=game-1&game_code=ANDAR_BAHAR&username=Asha'

  rememberLaunchSearch(search, storage)
  rememberLaunchSearch('', storage)

  assert.equal(storedLaunchSearch(storage), search)
  assert.deepEqual(missingLaunchFields(readLaunchParams(storedLaunchSearch(storage))), [])
})
