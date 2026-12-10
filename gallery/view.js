// One scene, full window, scaled to fit — what it looks like without the gallery around it.
// view.html?scene=a1-cardplay&layout=wide&viewer=S&r=vue|js
import { createApp, h, ref } from 'vue'
import '../src/css/bridge.css'
import { SCENES } from '../scenes/index.js'
import { BridgeScene } from '../src/vue/index.js'
import { renderScene } from '../src/js/index.js'

const q = new URLSearchParams(location.search)
const scene = SCENES.find((s) => s.id === q.get('scene'))
const layout = q.get('layout') || 'wide'
const viewer = q.get('viewer') || null
const root = document.getElementById('app')
document.title = `${scene.id} · ${layout}${viewer ? ' · ' + viewer : ''}`
const size = () => ({ width: window.innerWidth, height: window.innerHeight })

if (q.get('r') === 'js') {
  const draw = () => renderScene(root, scene, { layout, viewer: viewer || undefined, ...size() })
  draw()
  window.addEventListener('resize', draw)
} else {
  const s = ref(size())
  window.addEventListener('resize', () => { s.value = size() })
  createApp({ render: () => h(BridgeScene, { scene, layout, viewer, width: s.value.width, height: s.value.height }) }).mount(root)
}
