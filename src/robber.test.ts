import { expect, test } from 'vitest'
import { sample, payout } from './game'
import { movePatch, recall, recentVisits, robberSites, robberPatch, visitKey } from './robberState'

function stopped(patch: Record<string, boolean>) {
  return Object.keys(patch).filter((key) => patch[key])
}

test('選択した建物だけを停止し、前の土地は同時に解除する', () => {
  const room = sample()
  const red = 'players/red/buildings/b0'
  const blue = 'players/blue/buildings/b0'
  const path = '/tiles/t0/blocked'
  room.players.red!.buildings!.b0.tiles!.t0.blocked = true
  const move = robberPatch(room, { number: 6, resource: 'grain', paths: [blue] })
  expect(move[red + path]).toBe(false)
  expect(stopped(move)).toEqual([blue + '/tiles/t1/blocked'])
  const clear = robberPatch(room, null)
  expect(clear[red + path]).toBe(false)
  expect(stopped(clear)).toEqual([])
})
test('同じ出目と資源が重なる都市も1区画だけ停止し、複数人を選べる', () => {
  const room = sample()
  const city = room.players.red!.buildings!.b0
  const land = city.tiles!.t0
  city.tiles!.t1 = { ...land }
  room.players.blue!.buildings!.b0.tiles!.t0 = { ...land }
  const paths = ['players/red/buildings/b0', 'players/blue/buildings/b0']
  const patch = robberPatch(room, { number: 8, resource: 'wood', paths })
  expect(stopped(patch)).toEqual(paths.map((p) => p + '/tiles/t0/blocked'))
  land.blocked = true
  expect(payout(room, 8).rows[0].gains.wood).toBe(2)
})

test('同じ状態から2人が移動しても、最後に確定した場所だけが残る', () => {
  const room = sample()
  const red = 'players/red/buildings/b0'
  const blue = 'players/blue/buildings/b0'
  const first = robberPatch(room, { number: 8, resource: 'wood', paths: [red] })
  const last = robberPatch(room, { number: 6, resource: 'grain', paths: [blue] })
  expect(stopped(first)).toEqual([red + '/tiles/t0/blocked'])
  expect(stopped({ ...first, ...last })).toEqual([blue + '/tiles/t1/blocked'])
  expect(stopped({ ...first, ...robberPatch(room, null) })).toEqual([])
})

const blue = 'players/blue/buildings/b0'
const orange = 'players/orange/buildings/b2'
const wheat = { number: 6, resource: 'grain' } as const

test('出目と資源が同じでも対象が異なる土地は別々に記憶し、再利用すると先頭に移す', () => {
  const room = sample()
  const first = { ...wheat, paths: [blue] }
  const second = { ...wheat, paths: [orange] }
  room.robberHistory = movePatch(room, first).robberHistory
  room.robberHistory = movePatch(room, second).robberHistory
  room.robberHistory = movePatch(room, null).robberHistory
  room.robberHistory = movePatch(room, null).robberHistory
  room.robberHistory = movePatch(room, first).robberHistory
  expect(room.robberHistory.map(visitKey)).toEqual([
    '6/grain/blue_b0:legacy',
    'none',
    '6/grain/orange_b2:legacy',
  ])
  const sites = robberSites(room)
  expect(recall(sites, room.robberHistory[0]).added).toEqual([])
  expect(recall(sites, room.robberHistory[2]).selected.map((s) => s.path)).toEqual([orange])
})

test('都市への変更を反映し、新しく隣接した建物だけが未選択の追加候補になる', () => {
  const room = sample()
  room.robberHistory = movePatch(room, { ...wheat, paths: [blue] }).robberHistory
  const source = room.robberHistory[0]
  room.players.blue!.buildings!.b0.kind = 'city'
  room.players.red!.buildings!.b0.tiles!.t2 = { ...wheat, blocked: false }
  const { selected, added } = recall(robberSites(room), source)
  expect(selected.map((s) => s.label)).toEqual(['都市 1'])
  expect(added.map((s) => s.key)).toEqual(['red_b0'])
  const patch = movePatch(room, { ...wheat, paths: [blue, added[0].path], source })
  expect(patch.robberHistory).toHaveLength(1)
  expect(recall(robberSites(room), patch.robberHistory[0]).added).toEqual([])
})

test('建物削除・番号の再利用・土地の変更で古いチェックを復活させない', () => {
  const room = sample()
  const [source] = movePatch(room, { ...wheat, paths: [blue, orange] }).robberHistory
  const buildings = room.players.blue!.buildings!
  const original = buildings.b0
  delete buildings.b0
  room.players.orange!.buildings!.b2.tiles!.t0.number = 9
  expect(recall(robberSites(room), source)).toEqual({ selected: [], added: [] })
  buildings.b0 = { ...original, id: crypto.randomUUID() }
  const result = recall(robberSites(room), source)
  expect(result.selected).toEqual([])
  expect(result.added.map((s) => s.path)).toEqual([blue])
})

test('旧ルームで停止中の土地も初回の移動時に記憶する', () => {
  const room = sample()
  room.players.blue!.buildings!.b0.tiles!.t1.blocked = true
  expect(recentVisits(room, robberSites(room)).map(visitKey)).toEqual(['6/grain/blue_b0:legacy'])
  expect(movePatch(room, null).robberHistory.map(visitKey)).toEqual(['none', '6/grain/blue_b0:legacy'])
})
