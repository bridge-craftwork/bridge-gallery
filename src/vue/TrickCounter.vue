<template>
  <div :class="['bg-counter', 'bg-abs', { tap: !!it.last, on: it.last?.on }]" :style="box(it, { fontSize: `${it.font}px` })" :data-act="it.last ? 'lasttrick' : null" :data-value="it.last ? it.value : null">
    <div
      v-for="key in ['them', 'us']"
      :key="key"
      :class="['arm', key, { reached: it[key].reached }]"
      :style="box(it[key], { paddingBottom: `${it[key].padBottom}px`, ...(it[key].padLeft ? { paddingLeft: `${it[key].padLeft}px` } : {}) })"
    >
      <span class="n">{{ it[key].count }}</span>
      <span class="of">of {{ it[key].need }}</span>
    </div>
    <span v-if="it.last" :class="['lt', { on: it.last.on }]" :style="box(it.last, { fontSize: `${it.last.font}px` })">{{ it.last.text }}</span>
  </div>
</template>

<script setup>
// The L-shaped trick counter; once a trick is done it is also the "last trick" button.
// Twin of renderCounter in src/js.
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
