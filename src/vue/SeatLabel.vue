<template>
  <div :class="['bg-label', 'bg-abs', { vul: it.vul, active: it.active, right: it.alignRight }]" :style="box({ x: it.x, y: it.y, h: it.h })">
    <span class="seat">{{ it.seat }}</span>
    <span v-if="it.name" class="name">{{ it.name }}</span>
    <span v-if="it.sub" class="sub">{{ it.sub }}</span>
    <span v-if="it.dealer" class="dlr">D</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
