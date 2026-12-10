<template>
  <div :class="['bg-texthand', 'bg-abs', { right: it.alignRight }]" :style="box(it, { fontSize: `${it.font}px`, lineHeight: `${it.lh}px` })">
    <div v-for="(l, i) in it.lines" :key="i" class="ln">
      <span :class="['s', { red: l.red }]">{{ l.symbol }}</span>
      <span class="rk">{{ l.ranks }}</span>
    </div>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
