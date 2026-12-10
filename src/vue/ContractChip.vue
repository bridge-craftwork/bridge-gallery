<template>
  <div :class="['bg-chip', 'bg-abs', { open: it.open }]" :style="box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` })" data-act="contract">
    <ChipParts :c="it" />
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import ChipParts from './ChipParts.vue'
defineProps({ it: { type: Object, required: true } })
</script>
