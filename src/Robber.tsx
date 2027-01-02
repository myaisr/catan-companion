import { useState } from 'react'
import { Ban, Check, ChevronRight, History, Plus } from 'lucide-react'
import { Modal } from './Controls'
import {
  goods,
  rolls,
  resourceKeys,
  structures,
  type Resource,
  type Room,
  type RobberVisit,
} from './game'
import { House, ResourceIcon } from './Tokens'
import {
  robberSites,
  matchingSites,
  recentVisits,
  recall,
  visitKey,
  type Destination,
  type Site,
} from './robberState'

export type MoveRobber = (destination: Destination | null) => void

export function Robber({ room, move }: { room: Room; move?: MoveRobber }) {
  const [open, setOpen] = useState(false)
  const sites = robberSites(room)
  const visits = recentVisits(room, sites)
  const stopped = sites.flatMap((s) => s.tiles.filter((t) => t.blocked).map((t) => ({ ...t, site: s })))
  const places = [...new Set(stopped.map((t) => t.number + ' ' + goods[t.resource]))]
  return (
    <div className="robber">
      <div className="flex items-center gap-2">
        <Ban size={16} />
        <b>盗賊</b>
        <span>{places.length ? places.join('、') : '停止なし'}</span>
        {(move || visits.length > 0) && (
          <button className="secondary compact ml-auto" onClick={() => setOpen(true)}>
            {move ? '位置を変更' : '履歴'}
          </button>
        )}
      </div>
      {stopped.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
          {stopped.map(({ site }, i) => (
            <span className="flex items-center gap-1" key={i}>
              <House color={site.color} />
              {site.name}・{site.label}
            </span>
          ))}
        </div>
      )}
      {open && (
        <RobberForm
          sites={sites}
          visits={visits}
          active={stopped.map(({ site }) => site.path)}
          close={() => setOpen(false)}
          move={move}
        />
      )}
    </div>
  )
}

function identity(s: Site) {
  return s.key + ':' + s.id
}

function RobberForm({
  sites,
  visits,
  active,
  close,
  move,
}: {
  sites: Site[]
  visits: RobberVisit[]
  active: string[]
  close: () => void
  move?: MoveRobber
}) {
  const [list, setList] = useState(visits.length > 0)
  const [source, setSource] = useState<RobberVisit>()
  const [number, setNumber] = useState<number>()
  const [resource, setResource] = useState<Resource>()
  const [checked, setChecked] = useState<string[]>([])
  function choose(visit?: RobberVisit) {
    setSource(visit)
    setNumber(visit?.number)
    setResource(visit?.resource === 'none' ? undefined : visit?.resource)
    setChecked(visit ? recall(sites, visit).selected.map(identity) : [])
    setList(false)
  }
  function save(destination: Destination | null) {
    move?.(destination)
    close()
  }
  if (list || !move)
    return (
      <Modal title={move ? '盗賊の移動' : '盗賊の履歴'} close={close}>
        {move && (
          <div className="flex gap-2 mb-4">
            <button className="primary grow" onClick={() => choose()}>
              <Plus size={16} />
              新しい土地
            </button>
            <button className="secondary" onClick={() => save(null)}>
              停止なし
            </button>
          </div>
        )}
        <h3 className="flex gap-2 items-center">
          <History size={16} />
          最近使った土地
        </h3>
        {move && <p className="hint mt-1">土地を選ぶと、前回の建物を確認・変更できます。</p>}
        <div className="mt-3 grid gap-2">
          {visits.map((visit, i) => {
            const { selected, added } = recall(sites, visit)
            const empty = visit.resource === 'none'
            const current =
              i === 0 &&
              (empty
                ? !active.length
                : selected.length > 0 &&
                  selected.length === active.length &&
                  selected.every((s) => active.includes(s.path)))
            const hasCandidates =
              visit.resource !== 'none' && matchingSites(sites, visit.number, visit.resource).length > 0
            const selectable = !!move && (empty || hasCandidates)
            return (
              <button
                key={visitKey(visit)}
                className="robber-visit"
                aria-current={current}
                disabled={!selectable}
                onClick={() => choose(visit)}
              >
                <span className="grow min-w-0">
                  <span className="flex flex-wrap gap-2 items-center">
                    {visit.resource === 'none' ? (
                      <>
                        <Ban size={16} />
                        停止なし（砂漠など）
                      </>
                    ) : (
                      <>
                        <ResourceIcon item={visit.resource} />
                        <b>
                          {visit.number} {goods[visit.resource]}
                        </b>
                      </>
                    )}
                    {current && <span className="robber-now">現在</span>}
                    {!!added.length && <span className="robber-new">NEW {added.length}</span>}
                  </span>
                  {!empty && (
                    <span className="mt-1 flex gap-x-3 gap-y-1 flex-wrap">
                      {selected.map((s) => (
                        <span key={s.key} className="flex gap-1 items-center">
                          <House color={s.color} />
                          {s.name}・{s.label}
                        </span>
                      ))}
                      {!selected.length && (
                        <small>{hasCandidates ? '建物を選び直してください' : '該当する建物なし'}</small>
                      )}
                    </span>
                  )}
                </span>
                {selectable && <ChevronRight size={17} className="shrink-0" />}
              </button>
            )
          })}
        </div>
      </Modal>
    )
  const tiles = sites.flatMap((s) => s.tiles)
  const options = resourceKeys.filter((r) => tiles.some((t) => t.number === number && t.resource === r))
  const matches = matchingSites(sites, number, resource)
  const added = source ? recall(sites, source).added : []
  const selected = matches.filter((s) => checked.includes(identity(s)))
  const loss = selected.reduce((sum, s) => sum + structures[s.building.kind].yield, 0)
  return (
    <Modal title="盗賊の移動" close={close}>
      {visits.length > 0 && (
        <button className="secondary compact mb-3" onClick={() => setList(true)}>
          <History size={15} />
          履歴に戻る
        </button>
      )}
      {source?.resource === 'none' ? (
        <>
          <p>砂漠や建物のない土地に移動し、産出停止を解除します。</p>
          <button className="primary mt-4 w-full" onClick={() => save(null)}>
            停止なしで確定
          </button>
        </>
      ) : (
        <>
          {source && resource ? (
            <div className="flex gap-2 items-center">
              <ResourceIcon item={resource} />
              <h3>
                {number} {goods[resource]}
              </h3>
            </div>
          ) : tiles.length ? (
            <>
              <h3>出目</h3>
              <div className="picker grid grid-cols-5 gap-1 mt-2">
                {rolls
                  .filter((n) => n !== 7)
                  .map((n) => (
                    <button
                      key={n}
                      disabled={!tiles.some((t) => t.number === n)}
                      aria-pressed={number === n}
                      onClick={() => {
                        if (n === number) return
                        setNumber(n)
                        const keys = resourceKeys.filter((r) =>
                          tiles.some((t) => t.number === n && t.resource === r),
                        )
                        setResource(keys.length === 1 ? keys[0] : undefined)
                        setChecked([])
                      }}
                    >
                      {n}
                    </button>
                  ))}
              </div>
              {options.length > 0 && (
                <>
                  <h3 className="mt-3">資源</h3>
                  <div className="options mt-2">
                    {options.map((r) => (
                      <button
                        key={r}
                        aria-label={goods[r]}
                        aria-pressed={resource === r}
                        onClick={() => {
                          if (resource !== r) {
                            setResource(r)
                            setChecked([])
                          }
                        }}
                      >
                        <ResourceIcon item={r} />
                        {goods[r]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <p>建物に土地を登録すると、ここで選べます。</p>
          )}
          {source && !matches.length && <p className="hint">該当する建物がありません。</p>}
          {matches.length > 0 && (
            <>
              <h3 className="mt-4">影響を受ける建物（複数選択）</h3>
              {!!added.length && (
                <p className="hint mt-1 mb-2">前回から増えた候補に NEW を付けました。</p>
              )}
              {matches.map((s) => (
                <label className="robber-site" key={identity(s)}>
                  <input
                    type="checkbox"
                    checked={checked.includes(identity(s))}
                    onChange={(e) =>
                      setChecked(
                        e.target.checked
                          ? [...checked, identity(s)]
                          : checked.filter((p) => p !== identity(s)),
                      )
                    }
                  />
                  <span>
                    <span className="flex flex-wrap gap-2 items-center">
                      <House color={s.color} />
                      <b>{s.name}</b>
                      {s.label}
                      {added.includes(s) && <span className="robber-new">NEW</span>}
                    </span>
                    <small>{s.tiles.map((t) => t.number + ' ' + goods[t.resource]).join(' ／ ')}</small>
                  </span>
                </label>
              ))}
            </>
          )}
          <div className="actions">
            <button className="secondary" onClick={() => save(null)}>
              停止なし
            </button>
            <button
              className="primary grow"
              disabled={!resource || !loss}
              onClick={() =>
                number &&
                resource &&
                save({ number, resource, source, paths: selected.map((s) => s.path) })
              }
            >
              <Check size={16} />
              {loss ? loss + '枚停止で確定' : '確定'}
            </button>
          </div>
          <p className="hint mt-2">砂漠や建物のない土地に移ったら「停止なし」を押します。</p>
        </>
      )}
    </Modal>
  )
}
