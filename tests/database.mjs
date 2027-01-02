import { readFileSync } from 'node:fs'
import { test, after, before } from 'node:test'
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing'

const env = await initializeTestEnvironment({
  projectId: 'demo-companion',
  database: { rules: readFileSync('database.rules.json', 'utf-8'), host: '127.0.0.1', port: 9000 },
})
const host = env.authenticatedContext('host').database()
const guest = env.authenticatedContext('guest').database()
const visitor = env.authenticatedContext('visitor').database()
const key = 'rooms/' + crypto.randomUUID()
const stamp = { '.sv': 'timestamp' }
const data = {
  host: 'host',
  updated: stamp,
  roll: 0,
  robber: false,
  target: 10,
  edition: 'standard',
  players: { red: { name: '赤' }, blue: { name: '青', owner: 'host' }, green: { name: '緑' } },
}
function change(db, patch) {
  return db.ref(key).update({ updated: stamp, ...patch })
}
before(async () => {
  await env.withSecurityRulesDisabled((c) => c.database().ref('hosts/host').set(true))
})
after(async () => env.cleanup())

test('作成者の許可・一覧と個別ルームの読み取り', async () => {
  await assertFails(guest.ref('hosts/guest').set(true))
  await assertFails(guest.ref(key).set({ ...data, host: 'guest' }))
  await assertSucceeds(host.ref(key).set(data))
  await assertFails(guest.ref('rooms').once('value'))
  await assertSucceeds(host.ref('rooms').orderByChild('host').equalTo('host').once('value'))
  await assertFails(env.unauthenticatedContext().database().ref(key).once('value'))
  await assertSucceeds(guest.ref(key).once('value'))
})
test('一人一席・席の横取りと代理編集の制限', async () => {
  await assertFails(change(visitor, { roll: 8 }))
  await assertSucceeds(change(guest, { 'players/red/name': 'ユキ', 'players/red/owner': 'guest' }))
  await assertFails(change(guest, { 'players/green/owner': 'guest' }))
  await assertFails(change(visitor, { 'players/red/owner': 'visitor' }))
  await assertFails(change(visitor, { 'players/red/name': '横取り' }))
  await assertFails(change(guest, { 'players/blue/name': '変更' }))
  await assertFails(change(guest, { 'players/red': null }))
  await assertSucceeds(change(host, { 'players/red/name': '変更' }))
  await assertSucceeds(change(guest, { roll: 8 }))
  await assertSucceeds(change(host, { road: 'blue' }))
  await assertFails(change(guest, { road: null }))
  await assertSucceeds(change(guest, { road: 'red' }))
  await assertSucceeds(change(guest, { road: null }))
})
test('建物・土地の入力制限', async () => {
  const base = 'players/red/buildings/b0'
  const building = { kind: 'city', tiles: { t0: { number: 8, resource: 'wool', blocked: false } } }
  await assertSucceeds(change(guest, { [base]: building }))
  await assertSucceeds(change(guest, { [base + '/tiles/t0/blocked']: true }))
  for (const patch of [
    { roll: 1 },
    { roll: 20 },
    { target: 2 },
    { 'players/red/name': 'A'.repeat(100) },
    { 'players/red/buildings/b12': building },
    { [base + '/tiles/t0/number']: 7 },
    { [base + '/tiles/t0/resource']: 'coins' },
    { [base + '/kind']: 'harbor' },
    { 'players/red/more': 'data' },
    { updated: 1000 },
  ])
    await assertFails(change(guest, patch))
  await assertSucceeds(change(guest, { [base]: null }))
  await assertFails(guest.ref(key).remove())
})
test('着席した参加者は他の席でも盗賊の停止だけを変更できる', async () => {
  const a = 'players/red/buildings/b0'
  const b = 'players/blue/buildings/b0'
  const tile = { number: 8, resource: 'wood', blocked: true }
  await assertSucceeds(
    change(host, {
      robber: true,
      [a]: { kind: 'city', tiles: { t0: tile } },
      [b]: { kind: 'settlement', tiles: { t0: { ...tile, blocked: false } } },
    }),
  )
  const move = { [a + '/tiles/t0/blocked']: false, [b + '/tiles/t0/blocked']: true }
  await assertFails(change(visitor, move))
  await assertSucceeds(change(guest, move))
  await assertSucceeds(change(guest, { [b + '/tiles/t0/blocked']: false }))
  for (const patch of [
    { [b + '/kind']: 'city' },
    { [b + '/tiles/t0/number']: 6 },
    { [b + '/tiles/t0/resource']: 'grain' },
    { [b + '/tiles/t0/blocked']: null },
    { [b + '/tiles/t0/blocked']: 1 },
    { [b + '/tiles/t1/blocked']: true },
    { robber: false },
  ])
    await assertFails(change(guest, { ...move, ...patch }))
  await assertFails(change(guest, { [b]: null }))
  await assertSucceeds(change(host, move))
  await assertSucceeds(change(host, { robber: false }))
  await assertFails(change(guest, { [b + '/tiles/t0/blocked']: false }))
})
test('履歴を停止と一括更新でき、閲覧者・不正な値・上限超過を拒否する', async () => {
  const id = crypto.randomUUID()
  const entry = {
    number: 8,
    resource: 'wood',
    sites: { red_b0: { id, selected: true }, blue_b0: { id: 'legacy', selected: false } },
  }
  const clear = { number: 0, resource: 'none' }
  const history = { robberHistory: [entry, clear] }
  const move = {
    ...history,
    'players/blue/buildings/b0/tiles/t0/blocked': false,
    'players/red/buildings/b0/tiles/t0/blocked': true,
  }
  await assertFails(change(guest, history))
  await assertSucceeds(change(host, { robber: true }))
  await assertSucceeds(change(guest, { 'players/red/buildings/b0/id': id }))
  await assertFails(change(guest, { 'players/blue/buildings/b0/id': id }))
  await assertFails(change(visitor, history))
  await assertSucceeds(change(guest, move))
  await assertSucceeds(change(host, { robberHistory: [clear, entry] }))
  for (const invalid of [
    null,
    'history',
    Array(33).fill(clear),
    [{ ...entry, number: 7 }],
    [{ ...entry, resource: 'gold' }],
    [{ ...entry, name: 'guest' }],
    [{ ...entry, sites: { red_b12: { id, selected: true } } }],
    [{ ...entry, sites: { red_b0: { id, selected: 'yes' } } }],
    [{ ...entry, sites: { red_b0: { id: 'other', selected: true } } }],
    [{ ...entry, sites: { red_b0: { id, selected: true, extra: 1 } } }],
    [{ ...entry, sites: null }],
    [{ ...clear, number: 6 }],
  ])
    await assertFails(change(guest, { robberHistory: invalid }))
  await assertFails(change(guest, { ...history, 'players/blue/buildings/b0/kind': 'city' }))
})
test('期限後はアクセス不可、作成者は削除可能', async () => {
  await env.withSecurityRulesDisabled((c) =>
    c
      .database()
      .ref(key + '/updated')
      .set(Date.now() - 90000000),
  )
  await assertFails(visitor.ref(key).once('value'))
  await assertFails(change(guest, { roll: 8 }))
  await assertSucceeds(host.ref(key).remove())
})

test('金鉱・進捗・ミッションボーナスの版別制限', async () => {
  const room = host.ref(key)
  const gold = { kind: 'settlement', tiles: { t0: { number: 8, resource: 'gold', blocked: false } } }
  const patch = { 'players/red/buildings/b0': gold }
  for (const edition of ['standard', 'pirates']) {
    await assertSucceeds(room.set({ ...data, edition }))
    await assertSucceeds(change(guest, { 'players/red/owner': 'guest' }))
    const valid = edition === 'pirates' ? assertSucceeds : assertFails
    await valid(change(guest, patch))
    await valid(change(guest, { 'players/red/progress': { lairs: 7, fish: 7, spices: 6 } }))
    await valid(change(guest, { 'players/red/missionPoints': 5 }))
    await valid(change(guest, { spices: 'red' }))
    await assertFails(change(guest, { fish: 'blue' }))
    await assertFails(change(guest, { 'players/red/progress/spices': 7 }))
    if (edition === 'pirates') {
      await assertSucceeds(change(host, { robber: true, 'players/blue/buildings/b0': gold }))
      await assertFails(change(guest, { 'players/blue/buildings/b0/tiles/t0/blocked': true }))
      await assertFails(change(guest, { robberHistory: [{ number: 0, resource: 'none' }] }))
      await assertFails(change(guest, { army: 'red' }))
      await assertSucceeds(change(host, { spices: 'blue' }))
      await assertFails(change(guest, { spices: null }))
    }
    await room.remove()
  }
})
