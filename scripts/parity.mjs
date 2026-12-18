// Parity check: every scene × layout × viewer, drawn by the Vue renderer and by
// the plain-JS renderer at scale 1, must produce the same pixels. So must every
// example in the Components view (scenes/components.js).
//   npm run parity            (starts its own server)
//   PARITY_URL=http://localhost:5190 npm run parity
import { createServer } from 'vite'
import { chromium } from 'playwright'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { SCENES, altViewer } from '../scenes/index.js'
import { COMPONENTS } from '../scenes/components.js'
import { LAYOUT_KEYS } from '../src/core/layouts.js'

let server = null
let base = process.env.PARITY_URL
if (!base) {
  server = await createServer({ configFile: new URL('../gallery/vite.config.js', import.meta.url).pathname, server: { port: 5191, strictPort: false } })
  await server.listen()
  base = server.resolvedUrls.local[0].replace(/\/$/, '')
}
mkdirSync('parity-out', { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1700, height: 1300 } })
const shot = async (q) => {
  await page.goto(`${base}/parity.html?${q}`)
  await page.waitForFunction(() => window.__ready === true)
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' })
  await page.waitForTimeout(50)
  return PNG.sync.read(await page.locator('.bg-outer').screenshot())
}
let failures = 0
let count = 0
async function compare(q, tag) {
  const a = await shot(q + '&r=vue')
  const b = await shot(q + '&r=js')
  count++
  if (a.width !== b.width || a.height !== b.height) { failures++; console.log(`✗ ${tag}: size ${a.width}x${a.height} vs ${b.width}x${b.height}`); return }
  const diff = new PNG({ width: a.width, height: a.height })
  const n = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 })
  if (n > 0) { failures++; writeFileSync(`parity-out/${tag}.diff.png`, PNG.sync.write(diff)); console.log(`✗ ${tag}: ${n} pixels differ`) }
}
for (const s of SCENES.filter((x) => !process.env.ONLY || x.id === process.env.ONLY)) {
  const viewers = s.orientation === 'viewer' ? [s.viewer, altViewer(s)].filter(Boolean) : [s.viewer]
  for (const layout of LAYOUT_KEYS) {
    for (const v of viewers) {
      await compare(`scene=${s.id}&layout=${layout}${v ? `&viewer=${v}` : ''}`, `${s.id}-${layout}${v ? '-' + v : ''}`)
    }
  }
}
// each example in the Components view
for (const c of COMPONENTS.filter((x) => !process.env.ONLY || x.id === process.env.ONLY)) {
  for (let n = 0; n < c.examples.length; n++) await compare(`part=${c.id}&n=${n}`, `part-${c.id}-${n}`)
}
await browser.close()
if (server) await server.close()
console.log(failures ? `${failures} of ${count} differ (see parity-out/)` : `all ${count} renderings match`)
process.exit(failures ? 1 : 0)
