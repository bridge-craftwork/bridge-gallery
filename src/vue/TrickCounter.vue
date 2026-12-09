<template>
  <div class="bg-counter bg-abs" :style="box(it, { fontSize: `${it.font}px` })">
    <div
      v-for="key in ['them', 'us']"
      :key="key"
      :class="['arm', key, { reached: it[key].reached }]"
      :style="box(it[key], { paddingBottom: `${it[key].padBottom}px`, ...(it[key].padLeft ? { paddingLeft: `${it[key].padLeft}px` } : {}) })"
    >
      <span class="n">{{ it[key].count }}</span>
      <span class="of">of {{ it[key].need }}</span>
    </div>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
