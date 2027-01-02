export const resources = { wood: '木材', brick: 'レンガ', wool: '羊毛', grain: '小麦', ore: '鉱石' }
export type Resource = keyof typeof resources
export const resourceKeys = Object.keys(resources) as Resource[]
export const goods = { ...resources, gold: '金貨' }
export type Good = keyof typeof goods
export function columns(room: Room): Good[] {
  return room.edition === 'pirates' ? [...resourceKeys, 'gold'] : resourceKeys
}
export const colors = {
  red: ['赤', '#d74d40'],
  blue: ['青', '#387cc3'],
  white: ['白', '#fafaf7'],
  orange: ['オレンジ', '#ed8929'],
  green: ['緑', '#349165'],
  brown: ['茶', '#8d5941'],
} as const
export type Color = keyof typeof colors
export const colorKeys = Object.keys(colors) as Color[]
export const baseColors = colorKeys.slice(0, 4)
export const editions = { standard: 'スタンダード版', pirates: '探検者と海賊版' }
export const structures = {
  settlement: { name: '開拓地', points: 1, yield: 1 },
  city: { name: '都市', points: 2, yield: 2 },
  harbor: { name: '開拓港', points: 2, yield: 1 },
}
export const badges = { road: '最長交易路', army: '最大騎士力' }
export const missions = { lairs: '海賊のアジト', fish: '魚', spices: 'スパイス' }
export type Mission = keyof typeof missions
export const missionKeys = Object.keys(missions) as Mission[]
// CN3085, p.7: the starting space is index zero. The spice track is shorter.
export const missionTracks = {
  lairs: [0, 1, 1, 2, 2, 2, 3, 3],
  fish: [0, 1, 1, 2, 2, 2, 3, 3],
  spices: [0, 1, 1, 2, 2, 3, 3],
}
export const rolls = Array.from({ length: 11 }, (_, i) => i + 2)

export interface Tile {
  number: number
  resource: Good
  blocked: boolean
}
export interface Building {
  id?: string
  kind: keyof typeof structures
  tiles?: Record<string, Tile>
}
export interface Player {
  name: string
  owner?: string
  buildings?: Record<string, Building>
  progress?: Partial<Record<Mission, number>>
  missionPoints?: number
}
export type RobberVisit =
  | { number: 0; resource: 'none' }
  | {
      number: number
      resource: Resource
      sites: Record<string, { id: string; selected: boolean }>
    }

export interface Room extends Partial<Record<Mission, Color>> {
  edition: keyof typeof editions
  players: Partial<Record<Color, Player>>
  target: number
  robber: boolean
  robberHistory?: RobberVisit[]
  roll: number
  road?: Color
  army?: Color
}
export function seats(room: Room) {
  return colorKeys
    .filter((k) => room.players[k])
    .map((color) => ({ color, player: room.players[color]! }))
}
export function missionScore(room: Room, color: Color, mission: Mission) {
  const step = room.players[color]?.progress?.[mission] ?? 0
  const track = missionTracks[mission]
  const score = track[Math.min(step, track.length - 1)]
  const bonus = room[mission] === color ? 1 : 0
  return { score, bonus }
}
export function automaticPoints(room: Room, color: Color) {
  return missionKeys.reduce((sum, key) => {
    const { score, bonus } = missionScore(room, color, key)
    return sum + score + bonus
  }, 0)
}

export function vp(room: Room, color: Color) {
  const player = room.players[color]
  if (!player) return 0
  const base = Object.values(player.buildings ?? {}).reduce(
    (sum, b) => sum + structures[b.kind].points,
    0,
  )
  return (
    base +
    (room.edition === 'standard'
      ? [room.road, room.army].filter((x) => x === color).length * 2
      : (player.missionPoints ?? automaticPoints(room, color)))
  )
}
const counts = () => ({ wood: 0, brick: 0, wool: 0, grain: 0, ore: 0, gold: 0 })
export function payout(room: Room, number: number) {
  const total = counts()
  const rows = seats(room).map(({ color, player }) => {
    const gains = counts()
    if (rolls.includes(number) && number !== 7) {
      for (const building of Object.values(player.buildings ?? {})) {
        for (const tile of Object.values(building.tiles ?? {})) {
          if (tile.number !== number || (room.robber && tile.blocked)) continue
          if (tile.resource === 'gold' && room.edition !== 'pirates') continue
          const amount = tile.resource === 'gold' ? 2 : structures[building.kind].yield
          gains[tile.resource] += amount
          total[tile.resource] += amount
        }
      }
      // Gold-field production does not count as receiving a resource card.
      if (room.edition === 'pirates' && !resourceKeys.some((r) => gains[r] > 0)) {
        gains.gold++
        total.gold++
      }
    }
    return { color, player, gains }
  })
  return { rows, total }
}

export function sample(edition: Room['edition'] = 'standard'): Room {
  function building(kind: Building['kind'], ...lands: [number, Good][]): Building {
    return {
      kind,
      tiles: Object.fromEntries(
        lands.map(([number, resource], i) => ['t' + i, { number, resource, blocked: false }]),
      ),
    }
  }
  function player(name: string, ...items: Building[]): Player {
    return { name, buildings: Object.fromEntries(items.map((b, i) => ['b' + i, b])) }
  }
  if (edition === 'pirates') {
    return {
      edition,
      target: 17,
      roll: 8,
      robber: false,
      fish: 'blue',
      lairs: 'red',
      spices: 'white',
      players: {
        red: {
          ...player(
            'たろう',
            building('harbor', [6, 'ore'], [8, 'wood']),
            building('settlement', [8, 'grain'], [5, 'wool'], [10, 'brick']),
            building('settlement', [9, 'gold'], [4, 'grain']),
          ),
          progress: { lairs: 3, fish: 1, spices: 1 },
        },
        blue: {
          ...player(
            'はなこ',
            building('harbor', [6, 'grain'], [11, 'wool']),
            building('settlement', [8, 'gold'], [9, 'wood'], [3, 'brick']),
          ),
          progress: { lairs: 1, fish: 4 },
        },
        white: {
          ...player(
            'けんた',
            building('harbor', [6, 'wood'], [5, 'wool']),
            building('settlement', [4, 'grain'], [10, 'brick'], [2, 'ore']),
          ),
          progress: { fish: 2, spices: 5 },
        },
        orange: {
          ...player(
            'みさき',
            building('harbor', [8, 'wool'], [11, 'ore']),
            building('settlement', [3, 'grain'], [5, 'ore']),
            building('settlement', [8, 'gold'], [9, 'wood'], [12, 'ore']),
          ),
          progress: { lairs: 2, spices: 1 },
        },
      },
    }
  }
  return {
    edition: 'standard',
    target: 10,
    robber: true,
    roll: 8,
    road: 'red',
    army: 'orange',
    players: {
      red: player(
        'たろう',
        building('city', [8, 'wood'], [5, 'grain'], [10, 'wool']),
        building('city', [6, 'ore'], [3, 'brick']),
        building('settlement', [8, 'grain'], [11, 'wood'], [4, 'wool']),
      ),
      blue: player(
        'はなこ',
        building('settlement', [8, 'brick'], [6, 'grain'], [11, 'wool']),
        building('settlement', [9, 'ore'], [3, 'wood']),
        building('city', [4, 'wood'], [9, 'wool'], [12, 'grain']),
        building('settlement', [5, 'brick'], [10, 'ore']),
      ),
      white: player(
        'けんた',
        building('settlement', [6, 'wood'], [5, 'wool'], [9, 'grain']),
        building('city', [10, 'brick'], [2, 'ore']),
        building('settlement', [4, 'grain'], [6, 'brick']),
      ),
      orange: player(
        'みさき',
        building('city', [8, 'wool'], [9, 'wood'], [11, 'ore']),
        building('settlement', [3, 'grain'], [5, 'ore']),
        building('settlement', [6, 'grain'], [4, 'brick'], [10, 'wood']),
      ),
    },
  }
}
