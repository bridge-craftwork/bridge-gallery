<template>
  <div class="bg-board" :style="box(it, { fontSize: `${it.font}px` })">
    <div v-for="p in ['top', 'right', 'bottom', 'left']" :key="p" :class="['bar', p, { vul: it.bars[p] }]" />
    <div class="num">{{ it.number }}</div>
    <div v-if="it.dealerPos" class="d" :style="{ ...DEALER_SPOT[it.dealerPos], fontSize: `${Math.round(it.font * 0.6)}px` }">D</div>
  </div>
</template>

<script setup>
import { box, DEALER_SPOT } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
