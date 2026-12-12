<template>
  <div :class="['bg-bid', 'bg-abs', it.face.kind, { red: it.face.red, first: it.first, latest: it.latest, alert: it.alert, info: it.info != null }]" :style="box(it, { fontSize: `${it.font}px`, zIndex: it.z })" :data-act="it.info != null ? 'callinfo' : null" :data-value="it.info != null ? it.info : null" :data-tip="it.tip || null" :aria-label="it.tip || null">
    <div class="face">
      <span v-for="(line, i) in it.face.lines" :key="i" :class="i === 1 && it.face.nt ? 'nt' : null">{{ line }}</span>
    </div>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
