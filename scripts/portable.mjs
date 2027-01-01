// A build for design reviews only. Never include a live Firebase connection.
import { build } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const result = await build({
  mode: 'portable',
  define: { 'import.meta.env.VITE_FIREBASE_DATABASE_URL': '""' },
  build: { write: false, assetsInlineLimit: 1000000 },
})
const output = result.output
const scripts = output.filter((asset) => asset.type === 'chunk')
assert.equal(scripts.length, 1, 'Expected a standalone demo without the Firebase chunk')
const styles = output.filter((asset) => asset.fileName.endsWith('.css'))
assert.equal(styles.length, 1)
const logo = 'data:image/svg+xml;base64,' + (await readFile('public/mark.svg')).toString('base64')
const valley = 'data:image/webp;base64,' + (await readFile('public/valley.webp')).toString('base64')
const css = styles[0].source.toString().replaceAll('../valley.webp', valley)
assert(!/url\((?!data:)/.test(css), 'Missing inline asset')
const js = scripts[0].code.replaceAll('./mark.svg', logo).replaceAll(/<\/script/gi, '<\\/script')
const source = output.find((asset) => asset.fileName === 'index.html').source.toString()
const licenses = await Promise.all(
  [
    'react',
    'react-dom',
    'markdown-to-jsx',
    'scheduler',
    'lucide-react',
    'qrcode.react',
    '@fontsource-variable/lora',
    '@fontsource-variable/noto-sans-jp',
  ].map(async (name) => {
    const license = await readFile('node_modules/' + name + '/LICENSE', 'utf8')
    return name + '\n' + license
  }),
)
const html = source
  .replace(/<link rel="(?:apple-touch-icon|manifest)"[^>]*>/g, '')
  .replace('./mark.svg', logo)
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(
    '</body>',
    () => '<script type="module">' + js + '</script>\n<!--\n' + licenses.join('\n') + '\n-->\n</body>',
  )
assert(html.includes(js) && html.includes(css))
await mkdir('portable', { recursive: true })
await writeFile('portable/Catan-Companion.html', html)
