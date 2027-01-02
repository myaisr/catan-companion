import { Robber, type MoveRobber } from './Robber'
import { Dices, PackageOpen, Trophy, ChevronRight, X, Hand, Info } from 'lucide-react'
import { colors, goods, columns, seats, vp, payout, rolls, type Room, type Color } from './game'
import { House, ResourceIcon } from './Tokens'

interface SummaryProps {
  room: Room
  moveRobber?: MoveRobber
  allowRoll: boolean
  select: (n: number) => void
  edit: (color: Color) => void
}

function Scores({ room, edit }: Pick<SummaryProps, 'room' | 'edit'>) {
  return (
    <section className="panel scores">
      <h2>
        <Trophy />
        公開勝利ポイント
      </h2>
      <div className="scorelist">
        {seats(room).map(({ color, player }) => {
          const score = vp(room, color)
          return (
            <button key={color} onClick={() => edit(color)} aria-label={player.name + 'の得点と建物'}>
              <House color={color} />
              <strong>{player.name}</strong>
              <span className="track">
                <span
                  style={{
                    width: Math.min(100, (100 * score) / room.target) + '%',
                    background: colors[color][1],
                    boxShadow: color === 'white' ? 'inset 0 0 0 1px #727c77' : undefined,
                  }}
                />
              </span>
              <span className="points">
                <b>{score}</b> / {room.target}
              </span>
              <ChevronRight size={16} />
            </button>
          )
        })}
      </div>
    </section>
  )
}

export function Roll({ n }: { n: number }) {
  return <span className={'disc ' + ([6, 8].includes(n) ? 'red' : '')}>{n}</span>
}

function Distribution({ room, select, allowRoll }: Pick<SummaryProps, 'room' | 'select' | 'allowRoll'>) {
  const { rows, total } = payout(room, room.roll)
  return (
    <section className="panel distribution" aria-live="polite">
      <div className="flex justify-between items-center">
        <h2>
          <PackageOpen />
          今回の獲得資源
        </h2>
        {!!room.roll && (
          <button
            disabled={!allowRoll}
            className="current"
            aria-label="出目の選択を解除"
            onClick={() => select(0)}
          >
            出目 <b>{room.roll}</b>
            {allowRoll && <X size={15} />}
          </button>
        )}
      </div>
      {!room.roll ? (
        <p className="hint">
          {allowRoll
            ? '一覧で出目を選ぶと、配布する数を確認できます。'
            : '参加者が出目を選ぶと、配布する数が表示されます。'}
        </p>
      ) : room.roll === 7 ? (
        <p className="notice">
          7 は資源の産出がありません。
          {room.edition === 'standard'
            ? '手札を確認し、盗賊を移動してください。'
            : '金貨の補償もありません。手札を確認し、海賊船の処理を行ってください。'}
        </p>
      ) : (
        <table className="matrix" data-gold={room.edition === 'pirates'}>
          <thead>
            <tr>
              <th>プレイヤー</th>
              {columns(room).map((r) => (
                <th key={r}>
                  <ResourceIcon item={r} />
                  <span>{goods[r]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ color, player, gains }) => (
              <tr key={color}>
                <th scope="row">
                  <span className="who">
                    <House color={color} />
                    <strong>{player.name}</strong>
                  </span>
                </th>
                {columns(room).map((r) => (
                  <td key={r}>{gains[r] || <span className="dash">–</span>}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">合計</th>
              {columns(room).map((r) => (
                <td key={r}>{total[r]}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      )}
      {room.edition === 'pirates' && !!room.roll && room.roll !== 7 && (
        <small className="hint flex gap-1">
          <Info size={16} />
          資源の産出がない人には金貨1枚を加算済みです。
        </small>
      )}
    </section>
  )
}

export function Summary({ room, select, edit, allowRoll, moveRobber }: SummaryProps) {
  const players = seats(room)
  return (
    <div className="dashboard" data-many={players.length > 4}>
      <section className="panel yield">
        <div className="flex items-center justify-between">
          <h2>
            <Dices />
            出目別の獲得資源
          </h2>
          <span className="tip">
            {allowRoll ? (
              <>
                <Hand size={15} />
                出目をタップして選択
              </>
            ) : (
              '閲覧中'
            )}
          </span>
        </div>
        {room.edition === 'standard' && room.robber && <Robber room={room} move={moveRobber} />}
        <table className="production" data-viewer={!allowRoll}>
          <thead>
            <tr>
              <th>出目</th>
              {players.map(({ color, player }) => (
                <th key={color} scope="col">
                  <button
                    className="who"
                    onClick={() => edit(color)}
                    title={player.name + 'の建物を確認'}
                  >
                    <House color={color} />
                    <strong>{player.name}</strong>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rolls.map((n) => {
              const { rows } = payout(room, n)
              return (
                <tr
                  key={n}
                  className={n === room.roll ? 'active' : ''}
                  onClick={() => allowRoll && select(n === room.roll ? 0 : n)}
                >
                  <th scope="row">
                    <button
                      disabled={!allowRoll}
                      aria-label={'出目 ' + n}
                      aria-pressed={n === room.roll}
                    >
                      <Roll n={n} />
                    </button>
                  </th>
                  {n === 7 ? (
                    <td colSpan={players.length} className="seven">
                      資源の産出なし
                    </td>
                  ) : (
                    rows.map(({ color, gains }) => {
                      const items = columns(room).filter((r) => gains[r])
                      return (
                        <td key={color}>
                          <span className="gains">
                            {items.length ? (
                              items.map((r) => (
                                <span key={r} className="gain">
                                  <ResourceIcon item={r} />
                                  {gains[r] > 1 && <b>×{gains[r]}</b>}
                                </span>
                              ))
                            ) : (
                              <span className="dash">–</span>
                            )}
                          </span>
                        </td>
                      )
                    })
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
      <div className="side">
        <Distribution room={room} select={select} allowRoll={allowRoll} />
        <Scores room={room} edit={edit} />
      </div>
    </div>
  )
}
