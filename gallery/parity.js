// One scene, one renderer, scale 1 — for the parity screenshots.
import { createApp, h } from 'vue'
import '../src/css/bridge.css'
import { SCENES } from '../scenes/index.js'
import { BridgeScene } from '../src/vue/index.js'
import { renderScene } from '../src/js/index.js'

const q = new URLSearchParams(location.search)
const scene = SCENES.find((s) => s.id === q.get('scene'))
const opts = { layout: q.get('layout') || 'wide', viewer: q.get('viewer') || undefined }
const root = document.getElementById('app')
if (q.get('r') === 'js') {
  renderScene(root, scene, opts)
} else {
  createApp({ render: () => h(BridgeScene, { scene, layout: opts.layout, viewer: opts.viewer || null }) }).mount(root)
}
document.fonts.ready.then(() => { window.__ready = true })
