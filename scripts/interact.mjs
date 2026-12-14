// Interaction check: the same clicks on the Vue and plain-JS tables must emit
// the same events and end in the same pixels.
//   npm run interact            (starts its own server)
import { createServer } from 'vite'
import { chromium } from 'playwright'
import pixelmatch from 'pixelmatch'
import { PNG } from 'pngjs'
import { mkdirSync, writeFileSync } from 'node:fs'

let server = null
let base = process.env.PARITY_URL
if (!base) {
  server = await createServer({ configFile: new URL('../gallery/vite.config.js', import.meta.url).pathname, server: { port: 5192, strictPort: false } })
  await server.listen()
  base = server.resolvedUrls.local[0].replace(/\/$/, '')
}
const browser = await chromium.launch()
const STEPS = [
  { scene: 'a1-bidding', viewer: 'S', clicks: ['[data-act="level"][data-level="4"]', '[data-act="level"][data-level="3"]', '[data-call="3NT"]', '[data-act="card"]', '[data-act="contract"]'], expect: ['call', 'card'] },
  { scene: 'b3-defence', viewer: 'W', clicks: ['[data-act="card"]', '[data-act="action"]', '[data-act="seat"]'], expect: ['card', 'action', 'seat'] },
  { scene: 'b1-bidding', viewer: 'S', clicks: ['[data-call="XX"]', '[data-act="card"]'], expect: ['call', 'card'] },
  { scene: 'c1-console', viewer: '', clicks: ['[data-act="tilebid"]', '[data-call="P"]', '[data-act="card"]', '[data-act="claim"]'], expect: ['call', 'card', 'claim'] },
  { scene: 'c1-console', viewer: '', clicks: ['.bg-card[data-act="trick"]', '[data-act="tilemenu"]', '.bg-menu [data-id="take-over"]', '[data-act="tab"][data-value="bots"]', '[data-act="botmode"]'], expect: ['action', 'botmode'] },
  { scene: 'c1-console-planned', viewer: '', clicks: ['[data-act="script-play"]', '[data-act="tab"][data-value="rotation"]', '[data-act="rotation"]'], expect: ['script-play', 'rotation'] },
  { scene: 'c1-console-18', viewer: '', clicks: ['.st[data-table="Table 17"]', '[data-act="density"][data-value="4-up"]', '.st[data-table="Table 9"]'], expect: [], keepScroll: true },
  { scene: 'c1-console-18', viewer: '', clicks: ['[data-act="card"]', '[data-act="density"][data-value="4-up"]', '[data-act="claim"]'], expect: ['card', 'claim'] },
]
let failures = 0
for (const st of STEPS) {
  const shots = {}
  const events = {}
  for (const r of ['vue', 'js']) {
    const page = await browser.newPage({ viewport: { width: 1600, height: 900 } })
    await page.goto(`${base}/view.html?scene=${st.scene}&layout=wide${st.viewer ? `&viewer=${st.viewer}` : ''}&r=${r}&play=1`)
    await page.waitForFunction(() => window.__ready === true)
    // animations (the Help pulse) would make the two screenshots differ by timing alone
    // and macOS switches text between subpixel and greyscale antialiasing as layers change: pin it
    await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; -webkit-font-smoothing: antialiased !important; }' })
    for (const sel of st.clicks) {
      const el = page.locator(sel).first()
      if (!(await el.count())) { console.log(`✗ ${st.scene} ${r}: nothing matches ${sel}`); failures++; continue }
      await el.click({ force: true })
      await page.waitForTimeout(150)
    }
    events[r] = await page.evaluate(() => (window.__events || []).map((e) => e.type))
    if (st.keepScroll) {
      // the jump must have scrolled the desk away from the top
      const top = await page.evaluate(() => document.querySelector('.bg-desk').scrollTop)
      if (!(top > 0)) { failures++; console.log(`✗ ${st.scene} ${r}: status-grid jump did not scroll the desk`) }
      await page.evaluate(() => { window.__keepScroll = true })
    }
    await page.mouse.move(0, 0)
    await page.evaluate(() => {
      document.getElementById('event-log').style.display = 'none'
      // clicking scrolls the console desk to the clicked tile; compare both from the top
      if (!window.__keepScroll) document.querySelectorAll('.bg-desk').forEach((d) => { d.scrollTop = 0 })
    })
    await page.waitForTimeout(400)
    // console scenes: compare the desk of tables (where the clicks land). The top bar's text can
    // land a subpixel apart on Linux after a re-render; its static rendering is covered by parity.
    const target = (await page.locator('.bg-desk').count()) ? '.bg-desk' : '.bg-outer'
    shots[r] = PNG.sync.read(await page.locator(target).screenshot())
    await page.close()
  }
  const same = JSON.stringify(events.vue) === JSON.stringify(events.js)
  const want = JSON.stringify(events.vue) === JSON.stringify(st.expect)
  const a = shots.vue, b = shots.js
  const diff = new PNG({ width: a.width, height: a.height })
  const px = a.width === b.width && a.height === b.height ? pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 }) : -1
  if (px > 200) {
    mkdirSync('parity-out', { recursive: true })
    const tag = `interact-${st.scene}-${STEPS.indexOf(st)}`
    writeFileSync(`parity-out/${tag}.diff.png`, PNG.sync.write(diff))
    writeFileSync(`parity-out/${tag}.vue.png`, PNG.sync.write(a))
    writeFileSync(`parity-out/${tag}.js.png`, PNG.sync.write(b))
  }
  // static parity is exact; after clicks allow a few anti-aliasing pixels (Linux font hinting)
  if (!same || !want || px < 0 || px > 200) { failures++; console.log(`✗ ${st.scene}: events vue=${events.vue} js=${events.js} (want ${st.expect}); pixels differ: ${px}`) }
  else console.log(`✓ ${st.scene}: ${events.vue.join(', ')}`)
}
await browser.close()
if (server) await server.close()
process.exit(failures ? 1 : 0)
