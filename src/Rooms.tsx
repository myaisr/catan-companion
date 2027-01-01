import { useState } from 'react'
import {
  Check,
  Copy,
  ArrowRight,
  QrCode,
  UsersRound,
  Play,
  Plus,
  Link,
  BookOpen,
  LogOut,
  DoorOpen,
} from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import {
  baseColors,
  colorKeys,
  colors,
  editions,
  seats,
  missionKeys,
  missions,
  missionTracks,
  type Color,
  type Room,
} from './game'
import { House } from './Tokens'
import { Counter, Modal, type Change } from './Controls'

export function Setup({
  create,
  close,
  demo,
}: {
  create: (r: Room) => void
  close: () => void
  demo: boolean
}) {
  const [edition, setEdition] = useState<Room['edition']>('standard')
  const [target, setTarget] = useState(10)
  const [robber, setRobber] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [excluded, setExcluded] = useState<Color[]>([])
  const palette = expanded ? colorKeys : baseColors
  const chosen = palette.filter((c) => !excluded.includes(c))
  const minimum = expanded ? 5 : 3
  const [names, setNames] = useState<Partial<Record<Color, string>>>({})
  const [mine, setMine] = useState<Color | ''>('red')
  const isBase = edition === 'standard'
  return (
    <Modal title={demo ? 'デモルームを作成' : 'ルームを作成'} close={close}>
      {demo && (
        <p className="notice mb-4">
          動作確認用です。今のデモ内容を置き換えます。ほかの端末とは同期されません。
        </p>
      )}
      <div className="options">
        {(Object.keys(editions) as (keyof typeof editions)[]).map((k) => (
          <button
            key={k}
            aria-pressed={edition === k}
            onClick={() => {
              setEdition(k)
              setTarget(k === 'standard' ? 10 : 17)
            }}
          >
            {editions[k]}
          </button>
        ))}
      </div>
      {isBase ? (
        <label className="badge">
          <input type="checkbox" checked={robber} onChange={() => setRobber(!robber)} />
          盗賊による産出停止を管理する
        </label>
      ) : (
        <>
          <p className="hint my-2">
            最終シナリオの目標は17点です。お手元のルールに合わせて変更できます。
          </p>
          <Counter label="目標ポイント" min={1} value={target} change={setTarget} />
        </>
      )}
      <label className="badge">
        <input
          type="checkbox"
          checked={expanded}
          onChange={() => {
            if (expanded && mine && !baseColors.includes(mine)) setMine('')
            setExcluded([])
            setExpanded(!expanded)
          }}
        />
        5〜6人用拡張（緑・茶を追加）
      </label>
      <h3 className="mt-4">
        参加する色を選択{' '}
        <small>
          （{chosen.length}人 / {minimum}〜{palette.length}人）
        </small>
      </h3>
      <div className="palette" style={{ gridTemplateColumns: 'repeat(' + palette.length + ', 1fr)' }}>
        {palette.map((c) => (
          <button
            key={c}
            aria-label={colors[c][0]}
            aria-pressed={chosen.includes(c)}
            onClick={() => {
              if (chosen.includes(c)) {
                setExcluded([...excluded, c])
                if (mine === c) setMine('')
              } else setExcluded(excluded.filter((k) => k !== c))
            }}
          >
            <House color={c} />
            {colors[c][0]}
          </button>
        ))}
      </div>
      {chosen.length < minimum && <p className="notice">{minimum}色以上選んでください。</p>}
      {chosen.map((c) => (
        <label key={c} className="flex items-center gap-3 my-2">
          <House color={c} />
          <input
            type="text"
            aria-label={colors[c][0] + 'の名前'}
            placeholder={colors[c][0] + 'プレイヤー'}
            value={names[c] ?? ''}
            maxLength={8}
            onChange={(e) => setNames({ ...names, [c]: e.target.value })}
          />
        </label>
      ))}
      {!demo && (
        <label className="flex items-center gap-4 mt-4">
          自分の色
          <select value={mine} onChange={(e) => setMine(e.target.value as Color | '')}>
            <option value="">代表者として管理のみ</option>
            {chosen.map((c) => (
              <option value={c} key={c}>
                {colors[c][0]}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        className="primary sticky bottom-0 mt-4 w-full"
        disabled={chosen.length < minimum}
        onClick={() => {
          const players: Room['players'] = {}
          chosen.forEach((c) => {
            players[c] = { name: names[c]?.trim() || colors[c][0] }
            if (c === mine && !demo) players[c]!.owner = 'host'
          })
          create({ edition, players, robber: isBase && robber, roll: 0, target })
        }}
      >
        ルームを作成 <ArrowRight size={18} />
      </button>
    </Modal>
  )
}

export function Claim({
  room,
  claim,
  close,
}: {
  room: Room
  claim: (c: Color, name: string) => void
  close: () => void
}) {
  const [color, setColor] = useState<Color>()
  const [name, setName] = useState('')
  return (
    <Modal title="自分の色を選択" close={close}>
      <p className="hint mb-3">作成者が入力した建物や得点はそのまま引き継げます。</p>
      <div className="seats flex gap-2 flex-wrap">
        {seats(room).map(({ player, color: c }) => (
          <button
            key={c}
            disabled={!!player.owner}
            aria-pressed={c === color}
            onClick={() => {
              setColor(c)
              setName(player.name)
            }}
          >
            <House color={c} />
            {player.name}
            {player.owner && '（参加中）'}
          </button>
        ))}
      </div>
      {color && (
        <input
          type="text"
          aria-label="プレイヤー名"
          maxLength={8}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      )}
      <div className="actions">
        <button className="secondary" onClick={close}>
          閲覧のみ
        </button>
        <button
          className="primary grow"
          disabled={!color || !!room.players[color]?.owner || !name.trim()}
          onClick={() => color && claim(color, name.trim())}
        >
          参加する
        </button>
      </div>
    </Modal>
  )
}

export function Management({
  room,
  close,
  host,
  demo,
  change,
  finish,
  setup,
  loadExample,
  claim,
  canClaim,
}: {
  room: Room
  close: () => void
  host: boolean
  demo: boolean
  change: Change
  finish: () => void
  setup: () => void
  loadExample: (edition: Room['edition']) => void
  claim: () => void
  canClaim: boolean
}) {
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const url = location.href
  const end = host ? 'ゲームを終了' : 'ルームを退出'
  if (confirm)
    return (
      <Modal title={end + 'しますか？'} close={close}>
        <p>
          {host
            ? 'ルームのゲームデータを削除します。元に戻せません。'
            : '招待URLがあれば、同じブラウザで再度参加できます。'}
        </p>
        <div className="actions">
          <button className="secondary" onClick={close}>
            キャンセル
          </button>
          <button className="danger" onClick={finish}>
            {end}
          </button>
        </div>
      </Modal>
    )
  return (
    <Modal title="ルーム管理" close={close}>
      {demo ? (
        <>
          <p className="notice">
            デモルームでは、すべての席を編集できます。共有には Firebase の設定が必要です。
          </p>
          <h3 className="mt-4 mb-2">サンプルを読み込む</h3>
          <div className="options">
            {(['standard', 'pirates'] as const).map((edition) => (
              <button
                key={edition}
                onClick={() => {
                  if (
                    window.confirm('今のデモを「' + editions[edition] + '」のサンプルに置き換えますか？')
                  )
                    loadExample(edition)
                }}
              >
                {editions[edition]}
              </button>
            ))}
          </div>
          <button className="secondary w-full mt-3" onClick={setup}>
            <Plus size={18} />
            新しいデモルームを作成
          </button>
        </>
      ) : (
        <>
          <h3 className="flex gap-2 items-center">
            <QrCode size={18} />
            招待用QRコード
          </h3>
          <QRCodeSVG value={url} size={176} marginSize={3} className="mx-auto" />
          <p className="hint mb-2">
            招待URLを知っている人は閲覧・参加できます。参加者だけに共有してください。
          </p>
          <div className="flex gap-2">
            <input
              aria-label="招待URL"
              type="text"
              readOnly
              value={url}
              onFocus={(e) => e.target.select()}
            />
            <button
              className="secondary shrink-0"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url)
                  setCopied(true)
                } catch {
                  alert('招待URLを選択してコピーしてください。')
                }
              }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'コピー済み' : 'コピー'}
            </button>
          </div>
          {canClaim && (
            <button className="primary w-full mt-4" onClick={claim}>
              自分の色を選択
            </button>
          )}
          {host && (
            <div className="mt-4">
              {seats(room)
                .filter((s) => s.player.owner)
                .map(({ color, player }) => (
                  <div className="flex items-center gap-3 py-1" key={color}>
                    <House color={color} />
                    {player.name}
                    <button
                      className="secondary compact ml-auto"
                      onClick={() => {
                        if (window.confirm('この席の編集権を解除しますか？'))
                          change('players/' + color + '/owner', null)
                      }}
                    >
                      席を空ける
                    </button>
                  </div>
                ))}
            </div>
          )}
        </>
      )}
      {host && room.edition === 'standard' && (
        <label className="badge">
          <input type="checkbox" checked={room.robber} onChange={() => change('robber', !room.robber)} />
          盗賊による産出停止を管理する
        </label>
      )}
      {host && room.edition === 'pirates' && (
        <Counter label="目標ポイント" min={1} value={room.target} change={(v) => change('target', v)} />
      )}
      <div className="actions">
        <button className="delete" onClick={() => setConfirm(true)}>
          <LogOut size={16} />
          {end}
        </button>
        <button className="primary" onClick={close}>
          閉じる
        </button>
      </div>
    </Modal>
  )
}

export function Home({
  demo,
  start,
  join,
  resume,
}: {
  demo: boolean
  start: () => void
  join: (id: string) => void
  resume?: () => void
}) {
  const [showGuide, setShowGuide] = useState(false)
  const [link, setLink] = useState('')
  return (
    <section className="panel max-w-md mx-auto grid gap-4">
      <h2>
        <DoorOpen />
        ルーム
      </h2>
      {resume && (
        <button className="primary" onClick={resume}>
          <Play size={18} />
          ゲームに戻る
        </button>
      )}
      {(!resume || demo) && (
        <>
          <button className={resume ? 'secondary' : 'primary'} onClick={start}>
            <Plus size={18} />
            {demo ? 'デモルームを作成' : 'ルームを作成'}
          </button>
          {demo ? (
            <p className="hint">動作確認用のデモです。ほかの端末とは同期されません。</p>
          ) : (
            <>
              <p className="hint">作成は許可された Google アカウントのみ。参加者はログイン不要です。</p>
              <h3 className="flex gap-2 items-center">
                <UsersRound size={19} />
                招待URLで参加
              </h3>
              <input
                type="text"
                placeholder="招待URLを貼り付け"
                value={link}
                onChange={(e) => setLink(e.target.value)}
              />
              <button className="secondary" disabled={!link.trim()} onClick={() => join(link.trim())}>
                <Link size={17} />
                ルームに参加
              </button>
            </>
          )}
        </>
      )}
      <button className="secondary" onClick={() => setShowGuide(true)}>
        <BookOpen size={18} />
        ルール早見表
      </button>
      {showGuide && (
        <Modal title="ルール早見表" close={() => setShowGuide(false)}>
          <Guide />
        </Modal>
      )}
    </section>
  )
}

export function Guide({ room }: { room?: Room }) {
  const [edition, setEdition] = useState<Room['edition']>('standard')
  const [expanded, setExpanded] = useState(false)
  const pirates = (room?.edition ?? edition) === 'pirates'
  const target = room?.target ?? (pirates ? 17 : 10)
  return (
    <section className={room ? 'panel guide' : 'guide'}>
      {room ? (
        <h2>
          <BookOpen />
          {editions[room.edition]}
        </h2>
      ) : (
        <>
          <div className="options" role="group" aria-label="ゲームの種類">
            {(Object.keys(editions) as Room['edition'][]).map((key) => (
              <button key={key} aria-pressed={edition === key} onClick={() => setEdition(key)}>
                {editions[key]}
              </button>
            ))}
          </div>
          <div className="options" role="group" aria-label="人数">
            <button aria-pressed={!expanded} onClick={() => setExpanded(false)}>
              3〜4人
            </button>
            <button aria-pressed={expanded} onClick={() => setExpanded(true)}>
              5〜6人
            </button>
          </div>
          {pirates && <p className="hint">最終シナリオのルールです。</p>}
        </>
      )}
      <p className="hint my-3">
        英語版の公式ルール（2025年）を参照しています。お手元の版と異なる場合は、付属の説明書を優先してください。
      </p>
      <h3>手番の流れ</h3>
      <p>
        出目に応じて全員が産出を処理し、手番の人が交易・建設を行います。
        {pirates
          ? '最後に船を移動し、探検やミッションを進めます。'
          : '発展カードは原則、買った次の手番以降に1手番1枚まで使えます。勝利点カードは例外です。'}
      </p>
      {(room ? seats(room).length > 4 : expanded) && (
        <p className="notice mt-2">
          5〜6人のペア手番制では、手番の人の左へ3人目が続けて行動します。追加の産出と他プレイヤーとの交易はありません。
          {pirates && '船の移動は可能です。'}ペアの両方が終わったら、手番を左に移します。
        </p>
      )}
      <h3>資源の産出</h3>
      <p>
        出目と同じ数字の土地に接する開拓地1つにつき、対応する資源を1枚受け取ります。
        {pirates
          ? '開拓港も1枚です。制圧済みの金鉱は建物1つにつき金貨2枚です。'
          : '都市は2枚です。盗賊がいる土地は産出しません。'}
      </p>
      {pirates && (
        <p>
          7以外で資源カードが0枚なら、補償として金貨1枚を受け取ります。金鉱だけが産出した場合も対象です。金貨2枚と好きな資源1枚の交換は、自分の手番に2回までです。
        </p>
      )}
      <h3>7 が出たら</h3>
      <p>
        産出はありません。資源カードが8枚以上の人は半分（端数切り捨て）を銀行に戻します。
        {pirates
          ? '金貨は枚数に含めません。海賊船を配置・移動し、その海域に船を持つ相手1人から、資源カード1枚をランダムに引きます。相手に資源がなければ金貨1枚を取れます。'
          : '盗賊を別の土地へ移し、その土地に建物を持つ相手1人から、資源カード1枚をランダムに引きます。'}
      </p>
      {pirates ? (
        <>
          <h3>ミッションの進め方</h3>
          <p>
            <b>海賊のアジト</b>
            　乗組員が計3人になったら、移動終了後に制圧。参加者は金貨2枚と1マス、英雄はさらに1マス進みます。
          </p>
          <p>
            <b>魚・スパイス</b>　評議会に届けた魚やスパイス1個ごとに、対応するマーカーを1マス進めます。
          </p>
          <p>各ミッションで最も先にいる人にボーナス1点。同じマスでは先着者が保持します。</p>
          <table className="track-table">
            <caption>進んだマスと得点（ボーナスを除く）</caption>
            <thead>
              <tr>
                <th>マス</th>
                {missionTracks.lairs.map((_, i) => (
                  <th key={i}>{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {missionKeys.map((k) => (
                <tr key={k}>
                  <th scope="row">{missions[k]}</th>
                  {missionTracks.lairs.map((_, i) => (
                    <td key={i}>{missionTracks[k][i] ?? '–'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <>
          <h3>称号</h3>
          <p>
            最長交易路は連続する街道5本以上、最大騎士力は使った騎士カード3枚以上で各2点。他の人が記録を上回ると称号が移ります。
          </p>
          <h3>銀行・港での交換</h3>
          <p>
            同じ資源4枚を別の資源1枚に交換できます。自分の建物がある港では、一般港は3枚、専門港は指定資源2枚で交換できます。
          </p>
        </>
      )}
      <h3>公開勝利ポイント</h3>
      <p>
        開拓地は1点、{pirates ? '開拓港' : '都市'}は2点。自分の手番に{target}点以上で勝利です。
        {!pirates && '非公開の勝利点カードはアプリの表示には含みません。'}
      </p>
    </section>
  )
}
