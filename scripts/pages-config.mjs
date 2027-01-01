const names = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  appId: 'VITE_FIREBASE_APP_ID',
  databaseURL: 'VITE_FIREBASE_DATABASE_URL',
}

// Accept the public Web SDK snippet as text. Never execute user input or
// forward extra fields from the snippet into the browser environment.
export function pagesConfig(env) {
  const raw = env.FIREBASE_WEB_CONFIG?.trim()
  if (raw && /private_key|client_secret|service_account|BEGIN .*PRIVATE KEY/.test(raw)) {
    throw new Error('Only a public Firebase Web configuration is allowed.')
  }
  const values = {}
  for (const [key, name] of Object.entries(names)) {
    const field = new RegExp('(?:^|[,{])\\s*["\']?' + key + '["\']?\\s*:\\s*["\']([^"\'\\s]+)["\']')
    values[name] = raw ? raw.match(field)?.[1] : env[name]?.trim()
  }
  if (!raw && !Object.values(values).some(Boolean) && env.PAGES_ENABLED !== 'true') return {}
  for (const [key, name] of Object.entries(names)) {
    if (!values[name]) throw new Error('Missing Firebase Web configuration field: ' + key)
  }
  const dbUrl = new URL(values.VITE_FIREBASE_DATABASE_URL)
  if (
    dbUrl.protocol !== 'https:' ||
    !/\.(firebaseio\.com|firebasedatabase\.app)$/.test(dbUrl.hostname) ||
    dbUrl.username ||
    dbUrl.password ||
    dbUrl.port ||
    dbUrl.pathname !== '/' ||
    dbUrl.search ||
    dbUrl.hash
  )
    throw new Error('Expected an HTTPS Realtime Database URL.')
  if (values.VITE_FIREBASE_AUTH_DOMAIN !== values.VITE_FIREBASE_PROJECT_ID + '.firebaseapp.com')
    throw new Error('Use the default Firebase authentication domain for this project.')
  return values
}
