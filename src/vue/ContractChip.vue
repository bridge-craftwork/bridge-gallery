<template>
  <div class="bg-chip bg-abs" :style="box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` })">
    <span class="level">{{ it.level }}</span>
    <span :class="['strain', { red: it.red, nt: it.nt }]">{{ it.strain }}</span>
    <span v-if="it.doubled" class="dbl">{{ it.doubled }}</span>
    <span class="decl">{{ it.declarer }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
