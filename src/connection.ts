import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithPopup,
  connectAuthEmulator,
} from 'firebase/auth'
import {
  getDatabase,
  ref,
  onValue,
  set,
  get,
  update,
  remove,
  serverTimestamp,
  orderByChild,
  query,
  equalTo,
  connectDatabaseEmulator,
} from 'firebase/database'
import { seats, type Room, type Color } from './game'

const config = import.meta.env
const app = initializeApp({
  apiKey: config.VITE_FIREBASE_API_KEY,
  appId: config.VITE_FIREBASE_APP_ID,
  projectId: config.VITE_FIREBASE_PROJECT_ID,
  authDomain: config.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: config.VITE_FIREBASE_DATABASE_URL,
})
const auth = getAuth(app)
const db = getDatabase(app)
if (import.meta.env.DEV && config.VITE_EMULATORS === 'true' && location.hostname === 'localhost') {
  connectAuthEmulator(auth, 'http://localhost:9099')
  connectDatabaseEmulator(db, 'localhost', 9000)
}

export type SharedRoom = Room & { host: string; updated: number }
const table = (id: string) => ref(db, 'rooms/' + id)
const day = 86400000

export async function create(room: Room) {
  const { user } = await signInWithPopup(auth, new GoogleAuthProvider())
  const allowed = await get(ref(db, 'hosts/' + user.uid))
  if (allowed.val() !== true)
    throw new Error('許可リストに登録されていません。作成者の UID は ' + user.uid + ' です。')
  // Spark has no scheduled job. Clean up this host’s abandoned rooms on creation.
  const old = await get(query(ref(db, 'rooms'), orderByChild('host'), equalTo(user.uid)))
  const offset = await new Promise<number>((resolve) =>
    onValue(ref(db, '.info/serverTimeOffset'), (s) => resolve(s.val() ?? 0), { onlyOnce: true }),
  )
  const expired: Promise<void>[] = []
  old.forEach((child) => {
    if (child.val().updated + day <= Date.now() + offset) expired.push(remove(child.ref))
  })
  await Promise.all(expired)
  for (const { player } of seats(room)) if (player.owner === 'host') player.owner = user.uid
  const id = crypto.randomUUID()
  await set(table(id), { ...room, host: user.uid, updated: serverTimestamp() })
  return id
}

export async function watch(
  id: string,
  receive: (room: SharedRoom, uid: string) => void,
  connected: (value: boolean) => void,
  lost: () => void,
) {
  await auth.authStateReady()
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user
  const connectivity = onValue(ref(db, '.info/connected'), (s) => connected(s.val() === true))
  let timeout: number
  let offset = 0
  const track = onValue(ref(db, '.info/serverTimeOffset'), (s) => (offset = s.val() ?? 0))
  const stop = onValue(
    table(id),
    (s) => {
      clearTimeout(timeout)
      const room = s.val() as SharedRoom | null
      if (!room || room.updated + day <= Date.now() + offset) {
        lost()
        return
      }
      receive(room, user.uid)
      timeout = window.setTimeout(lost, room.updated + day - Date.now() - offset)
    },
    lost,
  )
  return () => {
    clearTimeout(timeout)
    stop()
    track()
    connectivity()
  }
}

export function edit(id: string, path: string, value: unknown) {
  return update(table(id), { [path]: value, updated: serverTimestamp() })
}
export function claim(id: string, color: Color, name: string, uid: string) {
  return update(table(id), {
    ['players/' + color + '/owner']: uid,
    ['players/' + color + '/name']: name,
    updated: serverTimestamp(),
  })
}
export function finish(id: string) {
  return remove(table(id))
}
