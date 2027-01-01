import { expect, test } from 'vitest'
import { pagesConfig } from '../scripts/pages-config.mjs'

const web = {
  projectId: 'demo-companion',
  appId: '1:100:web:001',
  authDomain: 'demo-companion.firebaseapp.com',
  apiKey: 'fake-public-key',
  databaseURL: 'https://demo-companion-default-rtdb.asia-southeast1.firebasedatabase.app',
  measurementId: 'ignored',
}
test('Pages accepts Web SDK snippets and JSON, copying only public fields', () => {
  const json = JSON.stringify(web)
  const code = 'const firebaseConfig = ' + json.replace(/"([a-zA-Z]+)":/g, '$1: ') + ';'
  for (const snippet of [json, code]) {
    const result = pagesConfig({ FIREBASE_WEB_CONFIG: snippet })
    expect(result.VITE_FIREBASE_DATABASE_URL).toBe(web.databaseURL)
    expect(result.VITE_FIREBASE_PROJECT_ID).toBe(web.projectId)
    expect(Object.keys(result)).toHaveLength(5)
    expect(pagesConfig(result)).toEqual(result)
  }
})
test('Pages only uses demo with blank configuration', () => {
  expect(pagesConfig({})).toEqual({})
  expect(() => pagesConfig({ PAGES_ENABLED: 'true' })).toThrow()
  expect(() => pagesConfig({ VITE_FIREBASE_API_KEY: 'partial' })).toThrow()
  for (const overrides of [
    { databaseURL: 'https://fake.example.com' },
    { private_key: 'no' },
    { authDomain: 'bogus' },
  ]) {
    expect(() =>
      pagesConfig({ FIREBASE_WEB_CONFIG: JSON.stringify({ ...web, ...overrides }) }),
    ).toThrow()
  }
})
