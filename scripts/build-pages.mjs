import { execFileSync } from 'node:child_process'
import { pagesConfig } from './pages-config.mjs'
import { readFileSync } from 'node:fs'

const env = { ...process.env }
if (
  env.GITHUB_REPOSITORY === 'myaisr/catan-companion' &&
  !env.FIREBASE_WEB_CONFIG?.trim() &&
  !Object.keys(env).some((key) => key.startsWith('VITE_FIREBASE_') && env[key]?.trim())
) {
  env.FIREBASE_WEB_CONFIG = readFileSync(new URL('./firebase-web.json', import.meta.url), 'utf8')
}
const config = pagesConfig(env)
console.log(
  config.VITE_FIREBASE_DATABASE_URL ? 'Shared Firebase room build' : 'Demo build without Firebase',
)
delete process.env.FIREBASE_WEB_CONFIG
execFileSync('npm', ['run', 'build'], { stdio: 'inherit', env: { ...process.env, ...config } })
