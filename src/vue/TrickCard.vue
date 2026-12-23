<template>
  <div :class="['bg-trick', 'bg-abs', { red: it.red, lead: it.lead, win: it.win }]" :style="box(it, { fontSize: `${it.font}px`, zIndex: it.z })">
    <span class="r">{{ it.rank }}</span>
    <span class="s">{{ it.symbol }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
