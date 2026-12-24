<template>
  <div :class="['bg-label', 'bg-abs', { vul: it.vul, active: it.active, thinking: it.thinking, paused: it.paused, right: it.alignRight, center: it.alignCenter, help: it.help, drag: it.drag }]" :style="box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` })" data-act="seat" :data-seat="it.seat" :data-table="it.table || null" :data-drag="it.drag ? 'seat' : null" :data-name="it.drag ? it.name : null">
    <span class="seat">{{ it.seat }}</span>
    <span v-if="it.name" class="name">{{ it.name }}</span>
    <span v-if="it.bot" class="bot">BOT</span>
    <span v-if="it.sub" class="sub">{{ it.sub }}</span>
    <span v-if="it.hcp != null" class="hcp">{{ `${it.hcp} HCP` }}</span>
    <span v-if="it.dealer" class="dlr">D</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
