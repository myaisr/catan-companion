import { movePatch } from './robberState'
import { useState, useEffect, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  House,
  BookOpen,
  UsersRound,
  ChevronDown,
  Layers,
  Home as HomeIcon,
} from 'lucide-react'
import { Buildings } from './Buildings'
import { Summary } from './Summary'
import { Guide, Home, Claim, Management, Setup } from './Rooms'
import { sample, seats, editions, type Room, type Color } from './game'
import type { Change } from './Controls'
import type { SharedRoom } from './connection'
import '@fontsource-variable/noto-sans-jp'
import '@fontsource-variable/lora'
import './style.css'

const demo = !import.meta.env.VITE_FIREBASE_DATABASE_URL
const cloud = demo ? null : import('./connection')
const nav = [
  ['サマリー', LayoutDashboard],
  ['建物・得点', House],
  ['ルール早見表', BookOpen],
] as const
type Page = (typeof nav)[number][0] | 'ホーム'
type Dialog = 'manage' | 'setup' | 'claim' | ''
const cache = 'catan.demo.v1'
function initial() {
  if (!demo) return null
  try {
    const data = sessionStorage.getItem(cache)
    return data ? (JSON.parse(data) as Room) : sample()
  } catch {
    return sample()
  }
}
function parseLink(value: string) {
  return (
    value.match(/#room=([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/)?.[1] ??
    ''
  )
}

function App() {
  const [room, setRoom] = useState<Room | null>(initial)
  const [id, setId] = useState(() => (demo ? '' : parseLink(location.hash)))
  const [online, setOnline] = useState(false)
  const [uid, setUid] = useState('')
  const [page, setPage] = useState<Page>(room ? 'サマリー' : 'ホーム')
  const [dialog, setDialog] = useState<Dialog>('')
  const [selected, setSelected] = useState<Color>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const host = demo || (!!uid && uid === (room as SharedRoom | null)?.host)
  const members = room ? seats(room) : []
  const mine = members.find((s) => uid && s.player.owner === uid)?.color
  const color = members.find((s) => s.color === selected)?.color ?? mine ?? members[0]?.color
  const canPlay = host || !!mine
  const active = !!room && page !== 'ホーム'
  function close() {
    setDialog('')
  }
  function navigate(next: Page) {
    close()
    setPage(next)
    window.scrollTo(0, 0)
  }
  function leave() {
    if (!demo) history.replaceState(null, '', location.pathname + location.search)
    setId('')
    setRoom(null)
    setSelected(undefined)
    setOnline(false)
    navigate('ホーム')
  }
  useEffect(() => {
    if (demo)
      try {
        sessionStorage.setItem(cache, JSON.stringify(room))
      } catch {
        /* Private browsing may disable storage. */
      }
  }, [room])
  useEffect(() => {
    if (!id || !cloud) return
    let stopped = false,
      first = true,
      dispose: (() => void) | undefined
    function lost() {
      if (stopped) return
      leave()
      setError('ルームが終了したか、接続できませんでした。招待URLと通信状態をご確認ください。')
    }
    cloud
      .then((api) => {
        if (stopped) return
        return api
          .watch(
            id,
            (value, user) => {
              if (stopped) return
              setRoom(value)
              setUid(user)
              if (first) {
                navigate('サマリー')
                if (value.host !== user && !seats(value).some((s) => s.player.owner === user))
                  setDialog('claim')
                first = false
              }
            },
            (value) => {
              if (!stopped) setOnline(value)
            },
            lost,
          )
          .then((stop) => {
            if (stopped) stop()
            else dispose = stop
          })
      })
      .catch(lost)
    return () => {
      stopped = true
      dispose?.()
    }
  }, [id])

  useEffect(() => {
    function changed() {
      if (!demo && parseLink(location.hash) !== id) location.reload()
    }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [id])
  function open(id: string) {
    history.replaceState(null, '', '#room=' + id)
    setId(id)
    setRoom(null)
    setError('')
    setSelected(undefined)
  }
  async function create(value: Room) {
    setError('')
    if (!cloud) {
      setRoom(value)
      setSelected(undefined)
      navigate('サマリー')
      return
    }
    close()
    setBusy(true)
    try {
      open(await (await cloud).create(value))
    } catch (err) {
      setError(
        err instanceof Error && err.message.startsWith('許可')
          ? err.message
          : '作成できませんでした。Google ログインと作成権限を確認してください。',
      )
    } finally {
      setBusy(false)
    }
  }
  const change: Change = (path, value) => applyChanges({ [path]: value })
  function applyChanges(patch: Record<string, unknown>) {
    if (!room) return
    if (cloud) {
      if (!online) {
        setError('再接続後にもう一度操作してください。')
        return
      }
      cloud
        .then((api) => api.edit(id, patch))
        .catch(() => setError('変更を保存できませんでした。編集権限と接続を確認してください。'))
    } else {
      const copy = structuredClone(room)
      for (const [path, value] of Object.entries(patch)) {
        const keys = path.split('/')
        const key = keys.pop()!
        let obj: Record<string, unknown> = copy as unknown as Record<string, unknown>
        for (const part of keys) obj = (obj[part] ??= {}) as Record<string, unknown>
        if (value === null) delete obj[key]
        else obj[key] = value
      }
      setRoom(copy)
    }
  }
  async function finish() {
    close()
    if (cloud && host) {
      if (!online) {
        setError('再接続後に終了してください。')
        return
      }
      try {
        await (await cloud).finish(id)
      } catch {
        setError('終了できませんでした。再試行してください。')
        return
      }
    }
    leave()
    setError('')
  }
  function select(n: number) {
    change('roll', n)
    if (n && matchMedia('(max-width:760px)').matches) {
      const card = document.querySelector('.distribution')
      if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' })
    }
  }
  function show(c: Color) {
    setSelected(c)
    navigate('建物・得点')
  }
  const waiting = busy || (!!id && !room)
  return (
    <>
      <header>
        <div className="wrap top">
          <button className="brand" aria-label="ホーム" onClick={() => navigate('ホーム')}>
            <img src="./mark.svg" alt="" />
            Catan Companion
          </button>
          {room && (
            <nav>
              {nav.map(([label, Icon]) => (
                <button
                  key={label}
                  aria-current={page === label ? 'page' : undefined}
                  onClick={() => navigate(label)}
                >
                  <Icon />
                  {label}
                </button>
              ))}
            </nav>
          )}
          {room && (
            <button className="primary room" onClick={() => setDialog('manage')}>
              <UsersRound size={18} />
              {demo ? 'デモルーム' : 'ルーム'}
              <ChevronDown size={15} />
            </button>
          )}
        </div>
      </header>
      <main>
        <div className="hero">
          <div className="wrap">
            <h1>
              {page === 'サマリー' ? 'ゲームサマリー' : page === 'ホーム' ? 'Catan Companion' : page}
            </h1>
            {active ? (
              <div className="meta">
                <span>
                  <Layers />
                  {editions[room.edition]}
                </span>
                <i />
                <span>
                  <UsersRound />
                  {members.length}人
                </span>
                {!demo && (
                  <>
                    <i />
                    <span>{online ? '同期中' : '再接続中'}</span>
                  </>
                )}
              </div>
            ) : (
              <div className="meta">カタンの資源と得点をみんなで確認</div>
            )}
          </div>
        </div>
        <div className="wrap content">
          {error && (
            <div className="notice flex justify-between gap-2 mb-4" role="alert">
              {error}
              <button className="shrink-0" onClick={() => setError('')}>
                閉じる
              </button>
            </div>
          )}
          {!active ? (
            waiting ? (
              <p className="panel">接続しています…</p>
            ) : (
              <Home
                demo={demo}
                start={() => setDialog('setup')}
                join={(url) => {
                  const token = parseLink(url)
                  if (token) open(token)
                  else setError('正しい招待URLを入力してください。')
                }}
                resume={room ? () => navigate('サマリー') : undefined}
              />
            )
          ) : page === 'サマリー' ? (
            <Summary
              moveRobber={
                canPlay ? (destination) => applyChanges(movePatch(room, destination)) : undefined
              }
              room={room}
              allowRoll={canPlay}
              select={select}
              edit={show}
            />
          ) : page === '建物・得点' && color ? (
            <Buildings
              key={color}
              room={room}
              color={color}
              choose={show}
              change={change}
              canEdit={host || color === mine}
            />
          ) : (
            <Guide room={room} />
          )}
        </div>
      </main>
      <footer>
        <button onClick={() => navigate('ホーム')}>
          <HomeIcon size={14} />
          ホーム
        </button>
        <span>非公式のカタン用補助アプリ</span>
      </footer>
      {dialog === 'manage' && room && (
        <Management
          room={room}
          change={change}
          host={host}
          demo={demo}
          close={close}
          setup={() => setDialog('setup')}
          loadExample={(edition) => create(sample(edition))}
          finish={finish}
          claim={() => setDialog('claim')}
          canClaim={!mine}
        />
      )}
      {dialog === 'setup' && <Setup demo={demo} close={close} create={create} />}
      {dialog === 'claim' && room && (
        <Claim
          room={room}
          close={close}
          claim={async (c, name) => {
            close()
            try {
              await (await cloud!).claim(id, c, name, uid)
              setSelected(c)
            } catch {
              setError('この席には参加できませんでした。空いている色を選んでください。')
              setDialog('claim')
            }
          }}
        />
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
