<template>
  <header class="g-head">
    <div>
      <h1>Bridge Gallery</h1>
      <p v-if="view === 'components'" class="g-sub">Each component on its own, in its states, drawn live by both implementations from the same data as the scenes.</p>
      <p v-else class="g-sub">Every app's scenes at each supported layout, drawn live by both implementations. Nothing is captured or regenerated: change a component and reload. <span class="g-key">Dashed purple</span> marks a control that's designed but not built yet.</p>
    </div>
    <div class="g-controls">
      <div class="g-group g-views" role="group" aria-label="View">
        <button :aria-pressed="view === 'scenes'" @click="view = 'scenes'">Scenes</button>
        <button :aria-pressed="view === 'components'" @click="view = 'components'">Components</button>
      </div>
      <div v-if="view === 'components'" class="g-group" role="group" aria-label="Kinds of component">
        <button v-for="g in [{ key: 'all', title: 'All' }, ...GROUPS]" :key="g.key" :aria-pressed="group === g.key" @click="group = g.key">{{ g.title }}</button>
      </div>
      <div v-if="view === 'scenes'" class="g-group" role="group" aria-label="Apps">
        <button v-for="a in appTabs" :key="a.key" :aria-pressed="app === a.key" @click="app = a.key">{{ a.key === 'all' ? 'All apps' : a.key }}</button>
      </div>
      <div v-if="view === 'scenes'" class="g-group" role="group" aria-label="Layouts">
        <button v-for="(L, k) in LAYOUTS" :key="k" :aria-pressed="layouts.includes(k)" @click="toggle(layouts, k)">{{ L.label }}</button>
      </div>
      <div class="g-group" role="group" aria-label="Renderer">
        <button v-for="r in ['vue', 'js', 'both']" :key="r" :aria-pressed="renderer === r" @click="renderer = r">{{ r === 'both' ? 'Vue + JS' : r === 'vue' ? 'Vue' : 'Plain JS' }}</button>
      </div>
      <label class="g-size">Size <input v-model.number="cellW" type="range" min="260" max="900" step="20"> {{ cellW }}px</label>
    </div>
  </header>

  <main v-if="view === 'components'">
    <section v-for="g in shownGroups" :key="g.key" class="g-app">
      <h2>{{ g.title }}</h2>
      <div v-for="c in COMPONENTS.filter((x) => x.group === g.key)" :key="c.id" class="g-scene">
        <h3>{{ c.title }} <code>{{ c.id }}</code></h3>
        <p class="g-note">{{ c.note }}</p>
        <div class="g-cells">
          <figure v-for="ex in c.examples" :key="ex.label" class="g-cell">
            <div class="g-pair g-parts">
              <div v-for="r in renderer === 'both' ? ['vue', 'js'] : [renderer]" :key="r" class="g-r">
                <span v-if="renderer === 'both'" class="g-tag">{{ r === 'vue' ? 'Vue' : 'JS' }}</span>
                <PartView :example="ex" :renderer="r" :style="{ zoom: cellW / 560 }" />
              </div>
            </div>
            <figcaption>
              {{ ex.label }}
              <a class="g-open" :href="`view.html?scene=${ex.scene}&layout=wide&r=${renderer === 'js' ? 'js' : 'vue'}`" target="_blank" rel="noopener">in a scene ↗</a>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  </main>

  <main v-else>
    <section v-for="a in shownApps" :key="a.key" class="g-app">
      <h2>{{ a.title }}</h2>
      <p class="g-note">{{ a.note }}</p>
      <div v-for="s in scenesFor(a.key)" :key="s.id" class="g-scene">
        <h3>{{ s.phase }} <span v-if="s.planned === true" class="g-key">not built yet</span> <code>{{ s.id }}</code> <span class="g-orient">{{ s.orientation === 'viewer' ? 'your seat at the bottom' : 'South at the bottom' }}</span></h3>
        <div class="g-cells">
          <template v-for="k in layouts" :key="k">
            <figure v-for="v in viewersFor(s)" :key="k + (v || '')" class="g-cell">
              <div class="g-pair">
                <div v-if="renderer !== 'js'" class="g-r">
                  <span v-if="renderer === 'both'" class="g-tag">Vue</span>
                  <BridgeScene :scene="s" :layout="k" :viewer="v" :width="w" :height="hgt" />
                </div>
                <div v-if="renderer !== 'vue'" class="g-r">
                  <span v-if="renderer === 'both'" class="g-tag">JS</span>
                  <JsScene :scene="s" :layout="k" :viewer="v" :width="w" :height="hgt" />
                </div>
              </div>
              <figcaption>
                {{ LAYOUTS[k].label }}<template v-if="v"> · you sit {{ v }}</template><template v-else-if="s.orientation === 'compass'"> · teacher view</template>
                <a class="g-open" :href="viewUrl(s, k, v)" target="_blank" rel="noopener">open ↗</a>
                <a v-if="s.stage !== 'review'" class="g-open" :href="viewUrl(s, k, v) + '&play=1'" target="_blank" rel="noopener">play ↗</a>
              </figcaption>
            </figure>
          </template>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { LAYOUTS } from '../src/core/index.js'
import { BridgeScene } from '../src/vue/index.js'
import { APPS, SCENES, altViewer } from '../scenes/index.js'
import { COMPONENTS, GROUPS } from '../scenes/components.js'
import JsScene from './JsScene.vue'
import PartView from './PartView.vue'

const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('bg.' + k)); return v ?? d } catch { return d } }
const save = (k, v) => { try { localStorage.setItem('bg.' + k, JSON.stringify(v)) } catch { /* private mode */ } }

const appTabs = [{ key: 'all' }, ...APPS]
// the address: #components, #components/<group>, or an app key for its scenes
const hash = location.hash.slice(1)
const view = ref(hash.startsWith('components') ? 'components' : 'scenes')
const group = ref(GROUPS.find((g) => g.key === hash.split('/')[1])?.key || 'all')
const app = ref((view.value === 'scenes' && hash) || load('app', 'all'))
const shownGroups = computed(() => (group.value === 'all' ? GROUPS : GROUPS.filter((g) => g.key === group.value)))
const layouts = ref(load('layouts', ['wide', 'standard', 'tall']))
const renderer = ref(load('renderer', 'vue'))
const cellW = ref(load('cellW', 420))
watch(app, (v) => save('app', v))
watch([view, group, app], () => {
  history.replaceState(null, '', '#' + (view.value === 'scenes' ? app.value : group.value === 'all' ? 'components' : `components/${group.value}`))
})
watch(layouts, (v) => save('layouts', v), { deep: true })
watch(renderer, (v) => save('renderer', v))
watch(cellW, (v) => save('cellW', v))

const viewUrl = (s, k, v) => `view.html?scene=${s.id}&layout=${k}${v ? `&viewer=${v}` : ''}&r=${renderer.value === 'js' ? 'js' : 'vue'}`
const toggle = (list, k) => { const i = list.indexOf(k); i >= 0 ? list.splice(i, 1) : list.push(k) }
const shownApps = computed(() => (app.value === 'all' ? APPS : APPS.filter((a) => a.key === app.value)))
const scenesFor = (key) => SCENES.filter((s) => s.app === key)
const viewersFor = (s) => (s.orientation === 'viewer' && s.kind !== 'console' ? [s.viewer, altViewer(s)].filter(Boolean) : [s.viewer || null])
const hgt = computed(() => Math.round(cellW.value * 0.62))
const w = computed(() => (renderer.value === 'both' ? Math.round(cellW.value / 2) : cellW.value))
</script>
