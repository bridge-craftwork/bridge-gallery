// Screenshot the gallery (dev helper): node scripts/shot.mjs [url] [out] [width]
import { chromium } from 'playwright'
const [url = 'http://localhost:5190/', out = 'gallery.png', w = '1500'] = process.argv.slice(2)
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: Number(w), height: 1000 } })
p.on('pageerror', (e) => console.log('ERR', e.message))
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 300)) })
await p.goto(url); await p.waitForTimeout(1500)
await p.screenshot({ path: out, fullPage: true })
await b.close()
