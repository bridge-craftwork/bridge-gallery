// One scene (or one component example), one renderer, scale 1 — for the parity screenshots.
import { createApp, h } from 'vue'
import '../src/css/bridge.css'
import { SCENES } from '../scenes/index.js'
import { BridgeScene } from '../src/vue/index.js'
import { renderScene } from '../src/js/index.js'
import { COMPONENTS } from '../scenes/components.js'
import PartView from './PartView.vue'

const q = new URLSearchParams(location.search)
const scene = SCENES.find((s) => s.id === q.get('scene'))
const opts = { layout: q.get('layout') || 'wide', viewer: q.get('viewer') || undefined }
const root = document.getElementById('app')
if (q.get('part')) {
  const example = COMPONENTS.find((c) => c.id === q.get('part')).examples[Number(q.get('n'))]
  createApp({ render: () => h(PartView, { example, renderer: q.get('r') }) }).mount(root)
} else if (q.get('r') === 'js') {
  renderScene(root, scene, opts)
} else {
  createApp({ render: () => h(BridgeScene, { scene, layout: opts.layout, viewer: opts.viewer || null }) }).mount(root)
}
document.fonts.ready.then(() => { window.__ready = true })
