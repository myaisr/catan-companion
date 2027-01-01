import { test, expect } from 'vitest'
import { payout, vp, sample, seats, colorKeys, type Room } from './game'

test('両版の基本色は赤・青・白・オレンジで、拡張で緑と茶が加わる', () => {
  const base = ['red', 'blue', 'white', 'orange']
  for (const edition of ['standard', 'pirates'] as const) {
    expect(seats(sample(edition)).map(({ color }) => color)).toEqual(base)
  }
  expect(colorKeys).toEqual([...base, 'green', 'brown'])
})

test('出目別に土地を集計し、合計は全員分の和になる', () => {
  const room = sample()
  const { rows, total } = payout(room, 8)
  expect(rows[0].gains).toEqual({ wood: 2, brick: 0, wool: 0, grain: 1, ore: 0, gold: 0 })
  expect(total).toEqual({ wood: 2, brick: 1, wool: 2, grain: 1, ore: 0, gold: 0 })
  expect(payout(room, 6).total.grain).toBe(2)
})
test('同じ数字・同じ資源でも土地ごとに盗賊を適用できる', () => {
  const room = sample()
  const tile = room.players.red!.buildings!.b2.tiles!.t0
  tile.resource = 'wood'
  expect(payout(room, 8).total.wood).toBe(3)
  tile.blocked = true
  expect(payout(room, 8).total.wood).toBe(2)
  room.robber = false
  expect(payout(room, 8).total.wood).toBe(3)
})
test('未選択と7は産出しない', () => {
  for (const n of [0, 7]) expect(Object.values(payout(sample(), n).total)).toEqual([0, 0, 0, 0, 0, 0])
})
test('称号を移動した場合の得点', () => {
  const room = sample()
  expect(vp(room, 'red')).toBe(7)
  room.road = 'orange'
  expect(vp(room, 'red')).toBe(5)
  expect(vp(room, 'orange')).toBe(8)
})
test('開拓港は1枚・2点。進捗と手入力の得点を二重に数えない', () => {
  const room: Room = {
    edition: 'pirates',
    target: 17,
    robber: false,
    roll: 0,
    players: {
      blue: {
        name: 'A',
        buildings: {
          b0: { kind: 'harbor', tiles: { t0: { number: 3, resource: 'grain', blocked: false } } },
        },
        progress: { fish: 1 },
        missionPoints: 3,
      },
    },
  }
  expect(payout(room, 3).total.grain).toBe(1)
  expect(vp(room, 'blue')).toBe(5)
})
test('6人分の空席と隣接する土地のない建物を扱える', () => {
  const room = sample()
  room.players.green = { name: '緑', buildings: { b0: { kind: 'settlement' } } }
  room.players.brown = { name: '茶' }
  expect(seats(room).map((s) => s.color)).toEqual(colorKeys)
  expect(vp(room, 'green')).toBe(1)
  expect(vp(room, 'brown')).toBe(0)
  expect(payout(room, 3).rows).toHaveLength(6)
})

test('金鉱と補償金は別に計算し、7と未選択時は配布しない', () => {
  const room = sample('pirates')
  const { rows, total } = payout(room, 8)
  expect(rows.map((r) => r.gains.gold)).toEqual([0, 3, 1, 2])
  expect(total.gold).toBe(6)
  for (const n of [0, 7]) expect(payout(room, n).total.gold).toBe(0)
  expect(payout(room, 4).rows[0].gains.grain).toBe(1)
  expect(payout(sample(), 2).total.gold).toBe(0)
})
test('金鉱に接する開拓港と開拓地はそれぞれ金貨2枚、補償は1回のみ', () => {
  const room = sample('pirates')
  const player = room.players.blue!
  player.buildings!.b0.tiles!.t0 = { number: 8, resource: 'gold', blocked: false }
  expect(payout(room, 8).rows[1].gains.gold).toBe(5)
})
test('ミッションは得点表で換算し、ボーナスは移動できる', () => {
  const room = sample('pirates')
  room.players.red = { name: '赤', progress: { fish: 5, lairs: 6, spices: 5 } }
  expect(vp(room, 'red')).toBe(2 + 3 + 3 + 1)
  const prev = vp(room, 'blue')
  room.fish = 'red'
  expect(vp(room, 'red')).toBe(10)
  expect(vp(room, 'blue')).toBe(prev - 1)
  room.players.red.missionPoints = 0
  expect(vp(room, 'red')).toBe(0)
  delete room.players.red.missionPoints
  expect(vp(room, 'red')).toBe(10)
})
