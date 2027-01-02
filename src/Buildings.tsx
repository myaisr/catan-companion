import { useState } from 'react'
import {
  Anchor,
  Castle,
  House as Hut,
  Plus,
  Pencil,
  Trash2,
  Trophy,
  Award,
  Ban,
  UserRound,
  Check,
} from 'lucide-react'
import {
  badges,
  colors,
  missions,
  goods,
  columns,
  automaticPoints,
  missionKeys,
  missionTracks,
  missionScore,
  rolls,
  seats,
  structures,
  vp,
  type Building,
  type Room,
  type Color,
  type Tile,
} from './game'
import { House, ResourceIcon } from './Tokens'
import { Counter, Modal, type Change } from './Controls'
import { Roll } from './Summary'

const pieces = { settlement: Hut, city: Castle, harbor: Anchor }
function BuildingForm({
  room,
  building,
  close,
  save,
}: {
  room: Room
  building?: Building
  close: () => void
  save: (v: Building | null) => void
}) {
  const [kind, setKind] = useState(building?.kind ?? 'settlement')
  const [tiles, setTiles] = useState<(Partial<Tile> & { source?: string })[]>(
    Object.entries(building?.tiles ?? {}).map(([source, t]) => ({ ...t, source })),
  )
  const [active, setActive] = useState(tiles.length ? -1 : 0)
  const [deleting, setDeleting] = useState(false)
  const types: Building['kind'][] = ['settlement', room.edition === 'standard' ? 'city' : 'harbor']
  const valid = tiles.every((t) => t.number && t.resource)
  function update(fields: Partial<Tile>) {
    const updated = tiles.slice()
    updated[active] = { ...tiles[active], ...fields, blocked: false }
    setTiles(updated)
    if (
      updated[active].number &&
      updated[active].resource &&
      !(tiles[active]?.number && tiles[active]?.resource)
    )
      setActive(-1)
  }
  if (deleting)
    return (
      <Modal title="建物を削除しますか？" close={close}>
        <p>この建物と隣接する土地の登録を削除します。</p>
        <div className="actions">
          <button className="secondary" onClick={() => setDeleting(false)}>
            戻る
          </button>
          <button className="danger" onClick={() => save(null)}>
            削除する
          </button>
        </div>
      </Modal>
    )
  return (
    <Modal title={building ? '建物を編集' : '建物を追加'} close={close}>
      <div className="options">
        {types.map((t) => {
          const Icon = pieces[t]
          return (
            <button key={t} aria-pressed={t === kind} onClick={() => setKind(t)}>
              <Icon size={19} />
              {structures[t].name} · {structures[t].points} VP
            </button>
          )
        })}
      </div>
      <h3 className="mt-5">
        隣接する土地 <small>（最大3つ）</small>
      </h3>
      <p className="hint">
        資源を産出する土地だけを登録してください。
        {room.edition === 'pirates' && '金鉱はアジト制圧後に追加します。'}
      </p>
      <div className="grid gap-2 my-3">
        {tiles.map((t, i) => (
          <div className="land" key={i}>
            <button
              className="flex gap-2 items-center grow"
              disabled={!valid && active !== i}
              aria-pressed={active === i}
              onClick={() => setActive(active === i && valid ? -1 : i)}
            >
              {t.number ? <Roll n={t.number} /> : '出目未選択'}
              {t.resource ? (
                <>
                  <ResourceIcon item={t.resource} />
                  {t.resource === 'gold' ? '金鉱' : goods[t.resource]}
                </>
              ) : (
                '資源未選択'
              )}
              <Pencil size={13} />
            </button>
            <button
              className="icon"
              aria-label="土地を削除"
              onClick={() => {
                setTiles(tiles.filter((_, j) => j !== i))
                setActive(-1)
              }}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        {active >= 0 ? (
          <div className="picker">
            <div className="grid grid-cols-5 gap-1">
              {rolls
                .filter((n) => n !== 7)
                .map((n) => (
                  <button
                    key={n}
                    aria-pressed={tiles[active]?.number === n}
                    onClick={() => update({ number: n })}
                  >
                    <Roll n={n} />
                  </button>
                ))}
            </div>
            <div
              className={
                room.edition === 'pirates'
                  ? 'grid grid-cols-6 gap-1 mt-2'
                  : 'grid grid-cols-5 gap-1 mt-2'
              }
            >
              {columns(room).map((r) => (
                <button
                  key={r}
                  aria-pressed={tiles[active]?.resource === r}
                  onClick={() => update({ resource: r })}
                >
                  <ResourceIcon item={r} />
                  {r === 'gold' ? '金鉱' : goods[r]}
                </button>
              ))}
            </div>
            {tiles[active]?.number && tiles[active].resource && (
              <button className="secondary w-full mt-2" onClick={() => setActive(-1)}>
                決定
              </button>
            )}
          </div>
        ) : (
          tiles.length < 3 && (
            <button className="secondary" onClick={() => setActive(tiles.length)}>
              <Plus size={17} />
              土地を追加
            </button>
          )
        )}
      </div>
      <div className="actions">
        {building && (
          <button className="delete" onClick={() => setDeleting(true)}>
            <Trash2 size={17} />
            削除
          </button>
        )}
        <button
          className="primary grow"
          disabled={!valid}
          onClick={() =>
            save({
              kind,
              ...(building?.id ? { id: building.id } : {}),
              tiles: Object.fromEntries(
                tiles.map((t, i) => [
                  't' + i,
                  {
                    number: t.number!,
                    resource: t.resource!,
                    blocked: !!(
                      t.source &&
                      building?.tiles?.[t.source]?.blocked &&
                      building.tiles[t.source].number === t.number &&
                      building.tiles[t.source].resource === t.resource
                    ),
                  },
                ]),
              ),
            })
          }
        >
          <Check size={18} />
          保存する
        </button>
      </div>
    </Modal>
  )
}

export function Buildings({
  room,
  color,
  choose,
  change,
  canEdit,
}: {
  room: Room
  color: Color
  choose: (c: Color) => void
  change: Change
  canEdit: boolean
}) {
  const player = room.players[color]!
  const [modal, setModal] = useState('')
  const [name, setName] = useState(player.name)
  const path = 'players/' + color + '/'
  const manual = player.missionPoints !== undefined
  const calculated = automaticPoints(room, color)
  const buildings = player.buildings ?? {}
  const all = Object.entries(buildings)
  const upgrade = room.edition === 'standard' ? 'city' : 'harbor'
  const label = structures[upgrade].name
  const nextKey = Array.from({ length: 12 }, (_, i) => 'b' + i).find((k) => !buildings[k])
  function close() {
    setModal('')
  }
  return (
    <>
      <div className="seats flex flex-wrap gap-2">
        {seats(room).map((s) => (
          <button key={s.color} aria-pressed={s.color === color} onClick={() => choose(s.color)}>
            <House color={s.color} />
            {s.player.name}
          </button>
        ))}
      </div>
      <div className="dashboard">
        <section className="panel">
          <div className="flex justify-between items-center mb-5">
            <h2>
              <Hut />
              建物 <small>{all.length} 件</small>
            </h2>
            {canEdit && nextKey && (
              <button className="primary" onClick={() => setModal('new')}>
                <Plus size={17} />
                建物を追加
              </button>
            )}
          </div>
          {canEdit && room.robber && (
            <p className="hint mb-3">盗賊の位置はサマリーの「位置を変更」から動かせます。</p>
          )}
          {!canEdit && <p className="hint">この席の編集は本人と作成者のみ可能です。</p>}
          {!all.length && <p className="empty">まだ建物がありません。</p>}
          {all.map(([key, b]) => {
            const Icon = pieces[b.kind]
            const tiles = Object.entries(b.tiles ?? {})
            return (
              <article className="building" key={key}>
                <div className="flex items-center gap-2 flex-wrap">
                  <Icon size={19} color={colors[color][1]} />
                  <b>
                    {structures[b.kind].name}
                    {room.robber && ' ' + (Number(key.slice(1)) + 1)}
                  </b>
                  <small>{structures[b.kind].points} VP</small>
                  {canEdit && (
                    <div className="ml-auto flex gap-2">
                      {b.kind === 'settlement' && (
                        <button
                          className="secondary compact"
                          onClick={() => change(path + 'buildings/' + key + '/kind', upgrade)}
                        >
                          {label}に変更
                        </button>
                      )}
                      <button
                        className="icon"
                        aria-label={structures[b.kind].name + 'を編集'}
                        onClick={() => setModal(key)}
                      >
                        <Pencil size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {tiles.map(([id, t]) => (
                    <button key={id} className="tile" aria-pressed={room.robber && t.blocked} disabled>
                      <Roll n={t.number} />
                      <ResourceIcon item={t.resource} />
                      {t.resource === 'gold' ? '金鉱' : goods[t.resource]}
                      {room.robber && t.blocked && (
                        <>
                          <Ban size={14} />
                          停止中
                        </>
                      )}
                    </button>
                  ))}
                  {!tiles.length && <small>隣接する土地の登録なし</small>}
                </div>
              </article>
            )
          })}
        </section>
        <div className="side">
          <section className="panel">
            <h2>
              <UserRound />
              {player.name}
              {canEdit && (
                <button
                  className="icon"
                  aria-label="名前を変更"
                  onClick={() => {
                    setName(player.name)
                    setModal('name')
                  }}
                >
                  <Pencil size={16} />
                </button>
              )}
            </h2>
            <div className="flex items-center gap-2 mt-5">
              <Trophy size={18} />
              公開勝利ポイント
              <span className="points ml-auto">
                <b>{vp(room, color)}</b> / {room.target}
              </span>
            </div>
          </section>
          {room.edition === 'standard' ? (
            <section className="panel">
              <h2>
                <Award />
                称号 <small>任意</small>
              </h2>
              <p className="hint my-3">獲得すると前の所有者から移ります。</p>
              {(Object.keys(badges) as (keyof typeof badges)[]).map((k) => {
                const owner = room[k]
                return (
                  <label key={k} className="badge">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={owner === color}
                      onChange={() => change(k, owner === color ? null : color)}
                    />
                    {badges[k]}{' '}
                    {owner && owner !== color && <small>（{room.players[owner]?.name}）</small>}
                    <b className="ml-auto">2 VP</b>
                  </label>
                )
              })}
            </section>
          ) : (
            <section className="panel">
              <h2>
                <Award />
                ミッション <small>任意</small>
              </h2>
              <p className="hint mt-3">
                進んだマス数を入力してください。ボーナスは実物のタイルを持つ人が選びます。同じマスなら先着優先です。
              </p>
              {!manual &&
                missionKeys.map((k) => {
                  const owner = room[k]
                  const { score, bonus } = missionScore(room, color, k)
                  return (
                    <div key={k} className="mission">
                      <Counter
                        disabled={!canEdit}
                        label={missions[k]}
                        max={missionTracks[k].length - 1}
                        value={player.progress?.[k] ?? 0}
                        change={(v) => change(path + 'progress/' + k, v)}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={owner === color}
                            disabled={!canEdit}
                            onChange={() => change(k, owner === color ? null : color)}
                          />
                          ボーナス +1
                        </label>
                        <b>{score + bonus} VP</b>
                      </div>
                      {owner && owner !== color && (
                        <small>現在のボーナスは {room.players[owner]?.name} さん</small>
                      )}
                    </div>
                  )
                })}
              {manual ? (
                <Counter
                  label="ミッション合計点"
                  value={player.missionPoints!}
                  disabled={!canEdit}
                  change={(v) => change(path + 'missionPoints', v)}
                />
              ) : (
                <div className="flex justify-between mt-3 font-bold">
                  ミッション合計点<span>{calculated} VP</span>
                </div>
              )}
              <label className="badge">
                <input
                  type="checkbox"
                  disabled={!canEdit}
                  checked={manual}
                  onChange={() => change(path + 'missionPoints', manual ? null : calculated)}
                />
                合計点を手入力する
              </label>
              {manual && (
                <p className="hint">
                  ボーナス込みの得点を入力します。手入力をオフにすると、元の進捗とボーナスから再計算します。
                </p>
              )}
            </section>
          )}
        </div>
      </div>
      {modal === 'name' ? (
        <Modal title="名前を変更" close={close}>
          <input
            type="text"
            aria-label="プレイヤー名"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={8}
          />
          <button
            className="primary w-full mt-4"
            disabled={!name.trim()}
            onClick={() => {
              change(path + 'name', name.trim())
              close()
            }}
          >
            保存する
          </button>
        </Modal>
      ) : (
        modal && (
          <BuildingForm
            room={room}
            close={close}
            building={buildings[modal]}
            save={(value) => {
              if (modal === 'new' && value && room.edition === 'standard') {
                value.id = crypto.randomUUID()
              }
              change(path + 'buildings/' + (modal === 'new' ? nextKey : modal), value)
              close()
            }}
          />
        )
      )}
    </>
  )
}
