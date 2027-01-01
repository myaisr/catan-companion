import { execFileSync } from 'node:child_process'
import { pagesConfig } from './pages-config.mjs'
const config = pagesConfig(process.env)
console.log(
  config.VITE_FIREBASE_DATABASE_URL ? 'Shared Firebase room build' : 'Demo build without Firebase',
)
delete process.env.FIREBASE_WEB_CONFIG
execFileSync('npm', ['run', 'build'], { stdio: 'inherit', env: { ...process.env, ...config } })
