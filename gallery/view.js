// One scene, full window, scaled to fit — what it looks like without the gallery around it.
// view.html?scene=a1-cardplay&layout=wide&viewer=S&r=vue|js[&play=1]
// With play=1 the table is live: click calls and cards; placeholder bots answer.
import { createApp, h, ref } from 'vue'
import '../src/css/bridge.css'
import { SCENES } from '../scenes/index.js'
import { BridgeScene } from '../src/vue/index.js'
import { renderScene, createTable } from '../src/js/index.js'
import { apply } from './driver.js'

const q = new URLSearchParams(location.search)
const base = SCENES.find((s) => s.id === q.get('scene'))
const layout = q.get('layout') || 'wide'
const viewer = q.get('viewer') || base.viewer || null
const live = q.get('play') === '1'
const root = document.getElementById('app')
document.title = `${base.id} · ${layout}${viewer ? ' · ' + viewer : ''}${live ? ' · play' : ''}`
const size = () => ({ width: window.innerWidth, height: window.innerHeight })

// last-event readout, so clicks on chrome buttons and nameplates visibly do something
const log = document.createElement('div')
log.id = 'event-log'
Object.assign(log.style, { position: 'fixed', left: '10px', bottom: '10px', font: '13px ui-monospace, Menlo, monospace', color: '#cfe', background: 'rgb(0 0 0 / .7)', padding: '6px 10px', borderRadius: '6px', zIndex: 99, display: live ? 'block' : 'none' })
document.body.append(log)
let count = 0
const show = (ev) => { count++; log.textContent = `#${count} ${JSON.stringify(ev)}`; window.__events = [...(window.__events || []), ev] }

if (q.get('r') === 'js') {
  if (live) {
    let scene = base
    const t = createTable(root, scene, { layout, viewer: viewer || undefined, ...size(), on: (ev) => { show(ev); scene = apply(scene, ev, viewer); t.update(scene) } })
    window.addEventListener('resize', () => { const s = size(); t.resize(s.width, s.height) })
  } else {
    const draw = () => renderScene(root, base, { layout, viewer: viewer || undefined, ...size() })
    draw()
    window.addEventListener('resize', draw)
  }
} else {
  const s = ref(size())
  const scene = ref(base)
  window.addEventListener('resize', () => { s.value = size() })
  createApp({
    render: () => h(BridgeScene, {
      scene: scene.value, layout, viewer, width: s.value.width, height: s.value.height, interactive: live,
      onEvent: (ev) => { if (!live) return; show(ev); scene.value = apply(scene.value, ev, viewer) },
    }),
  }).mount(root)
}
document.fonts.ready.then(() => { window.__ready = true })
