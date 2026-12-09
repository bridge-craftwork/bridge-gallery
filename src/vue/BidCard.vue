<template>
  <div :class="['bg-bid', 'bg-abs', it.face.kind, { red: it.face.red, first: it.first, latest: it.latest }]" :style="box(it, { fontSize: `${it.font}px`, zIndex: it.z })">
    <div class="face">
      <span v-for="(line, i) in it.face.lines" :key="i" :class="i === 1 && it.face.nt ? 'nt' : null">{{ line }}</span>
    </div>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
