<template>
  <div :class="['bg-chrome', 'bg-abs', it.layout, it.kind, it.compact && 'compact']" :style="box(it)">
    <div v-for="side in ['left', 'right']" :key="side" :class="['grp', side]">
      <template v-for="(p, i) in it[side]" :key="i">
        <span v-if="p.t === 'brand'" :class="['brand', pl(p)]">{{ p.text }}</span>
        <span v-else-if="p.t === 'heading'" :class="['heading', pl(p)]">{{ p.text }}</span>
        <span v-else-if="p.t === 'title'" :class="['title', pl(p)]">
          <b>{{ p.text }}</b>
          <span v-if="p.sub" class="sub">{{ p.sub }}</span>
        </span>
        <span v-else-if="p.t === 'boards'" :class="['boards', pl(p)]">
          <span v-if="p.intro" class="intro">Intro</span>
          <i v-for="n in p.count" :key="n" :class="cx('num', p.marks?.[n], n === p.current && 'current')" data-act="board" :data-n="n">{{ n }}</i>
        </span>
        <span v-else-if="p.t === 'circles'" :class="['circles', pl(p)]">
          <span v-if="p.label" class="clabel">{{ p.label }}</span>
          <i v-for="(m, mi) in p.marks" :key="mi" :class="`dot ${m}`" />
        </span>
        <span v-else-if="p.t === 'button'" :class="[`btn ${p.style || 'plain'}`, pl(p)]" data-act="action" :data-id="actionId(p)" :data-tip="p.title || null" :aria-label="p.title || null">{{ p.text }}</span>
        <span v-else-if="p.t === 'source'" :class="['source', pl(p)]">
          <b>{{ p.text }}</b>
          <span v-if="p.pick" class="sub pick" data-act="boardpick">{{ `${p.sub} ▾` }}</span>
          <span v-else class="sub">{{ p.sub }}</span>
        </span>
        <span v-else-if="p.t === 'pill'" :class="[`pill ${p.tone || 'grey'}`, pl(p)]" data-act="action" :data-id="actionId(p)">{{ p.text }}</span>
        <span v-else-if="p.t === 'badge'" :class="[`badge ${p.tone || 'info'}`, pl(p)]">{{ p.text }}</span>
        <span v-else-if="p.t === 'url'" :class="['url', pl(p)]">{{ p.text }}</span>
        <span v-else-if="p.t === 'avatar'" :class="['avatar', pl(p)]">{{ p.text }}</span>
        <span v-else-if="p.t === 'seg'" :class="['tabs', pl(p)]">
          <span v-for="x in p.items" :key="x" :class="x === p.active ? 'tab on' : 'tab'" :data-act="p.act" :data-value="x.toLowerCase()">{{ x }}</span>
        </span>
        <span v-else-if="p.t === 'tabs'" :class="['tabs', pl(p)]">
          <span v-for="x in p.items" :key="x" :class="x === p.active ? 'tab on' : 'tab'" data-act="mode" :data-mode="x">{{ x }}</span>
        </span>
        <span v-else />
      </template>
    </div>
  </div>
</template>

<script setup>
// App chrome: title, board circles, toolbar. Twin of renderChrome in src/js.
import { actionId, box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
const cx = (...p) => p.filter(Boolean).join(' ')
// a piece that's designed but not built yet (`planned: true`) is marked
const pl = (p) => (p.planned ? 'planned' : null)
</script>
