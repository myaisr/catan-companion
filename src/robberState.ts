import { seats, structures, type Room, type Resource, type RobberVisit } from './game'

export function robberSites(room: Room) {
  return seats(room).flatMap(({ color, player }) =>
    Object.entries(player.buildings ?? {}).map(([key, building]) => ({
      key: color + '_' + key,
      // Rooms created before history support have no IDs. Newly built pieces always get one.
      id: building.id ?? 'legacy',
      path: 'players/' + color + '/buildings/' + key,
      color,
      name: player.name,
      building,
      label: structures[building.kind].name + ' ' + (Number(key.slice(1)) + 1),
      tiles: Object.values(building.tiles ?? {}),
    })),
  )
}

export type Site = ReturnType<typeof robberSites>[number]
export type Destination = {
  number: number
  resource: Resource
  paths: string[]
  source?: RobberVisit
}

export function matchingSites(sites: Site[], number?: number, resource?: Resource) {
  return sites.filter((s) => s.tiles.some((t) => t.number === number && t.resource === resource))
}

export function recall(sites: Site[], visit: RobberVisit) {
  if (visit.resource === 'none') return { selected: [], added: [] }
  const matches = matchingSites(sites, visit.number, visit.resource)
  const known = (s: Site) => visit.sites[s.key]?.id === s.id
  return {
    selected: matches.filter((s) => known(s) && visit.sites[s.key].selected),
    added: matches.filter((s) => !known(s)),
  }
}

function remember(sites: Site[], destination: Destination | null): RobberVisit {
  if (!destination) return { number: 0, resource: 'none' }
  const { number, resource, paths } = destination
  return {
    number,
    resource,
    sites: Object.fromEntries(
      matchingSites(sites, number, resource).map((s) => [
        s.key,
        { id: s.id, selected: paths.includes(s.path) },
      ]),
    ),
  }
}

// Unchecked candidates let us flag new buildings, but do not distinguish two hexes.
export function visitKey(visit: RobberVisit) {
  if (visit.resource === 'none') return 'none'
  const selected = Object.entries(visit.sites)
    .filter(([, s]) => s.selected)
    .map(([key, s]) => key + ':' + s.id)
    .sort()
  return [visit.number, visit.resource, ...selected].join('/')
}

export function recentVisits(room: Room, sites: Site[]) {
  if (room.robberHistory) return Object.values(room.robberHistory)
  // Preserve the previous position when moving for the first time in an existing room.
  const tile = sites.flatMap((s) => s.tiles).find((t) => t.blocked)
  if (!tile || tile.resource === 'gold') return []
  const paths = sites
    .filter((s) =>
      s.tiles.some((t) => t.blocked && t.number === tile.number && t.resource === tile.resource),
    )
    .map((s) => s.path)
  return [remember(sites, { number: tile.number, resource: tile.resource, paths })]
}

export function movePatch(room: Room, destination: Destination | null) {
  const sites = robberSites(room)
  const next = remember(sites, destination)
  const replace = new Set([visitKey(next)])
  if (destination?.source) replace.add(visitKey(destination.source))
  const remaining = recentVisits(room, sites).filter((v) => !replace.has(visitKey(v)))
  return {
    ...robberPatch(room, destination),
    robberHistory: [next, ...remaining].slice(0, 32),
  }
}

// One physical hex can affect a building only once, even if two adjacent hexes
// have identical dice numbers and resources.
export function robberPatch(room: Room, destination: Destination | null) {
  const patch: Record<string, boolean> = {}
  for (const site of robberSites(room)) {
    let pending = destination?.paths.includes(site.path)
    for (const [id, tile] of Object.entries(site.building.tiles ?? {})) {
      const blocked =
        !!pending && tile.number === destination?.number && tile.resource === destination.resource
      if (blocked) pending = false
      // Write the full set together so two simultaneous moves cannot leave both hexes blocked.
      patch[site.path + '/tiles/' + id + '/blocked'] = blocked
    }
  }
  return patch
}
