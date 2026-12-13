<template>
  <div class="bg-menu bg-abs" :style="box({ x: it.x, y: it.y, w: it.w })" :data-table="it.table">
    <span v-for="x in it.entries" :key="x.id" :class="['mi', { planned: x.planned }]" data-act="action" :data-id="x.id">{{ x.label }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
