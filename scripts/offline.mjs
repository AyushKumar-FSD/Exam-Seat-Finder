import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs'
import assert from 'node:assert/strict'

// Cache the exported app, including on-demand QR, PDF and spreadsheet chunks.
const assets = [
  '/',
  '/icon.svg',
  '/campus.svg',
  ...readdirSync('out/_next/static', { recursive: true })
    .filter((name) => /\.(js|woff2|css)$/.test(name))
    .map((name) => '/_next/static/' + name.replaceAll('\\', '/')),
]
assert(assets.some((file) => file.endsWith('.css')) && assets.some((file) => file.endsWith('.js')))
assert(assets.every((file) => statSync('out' + file).size || file === '/'))
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || ''
const paths = assets.map((path) => basePath + path)
const html = readFileSync('out/index.html', 'utf8')
for (const [, url] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
  assert(paths.includes(url.split('?')[0]), 'Unexpected asset path in exported page: ' + url)
}
const source = readFileSync('scripts/worker.js', 'utf8')
writeFileSync(
  'out/sw.js',
  `const assets=${JSON.stringify(paths)};\nconst build=${Date.now()};\n${source}`,
)
console.log(`Prepared ${assets.length} offline assets.`)
