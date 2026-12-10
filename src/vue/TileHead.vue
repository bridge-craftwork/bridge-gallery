<template>
  <div :class="['bg-tilehead', 'bg-abs', { watched: it.watched }]" :style="box(it)">
    <b>{{ it.name }}</b>
    <span class="tchip">{{ `Bd ${it.board}` }}</span>
    <span :class="['tchip', it.status]">{{ it.status }}</span>
    <span v-if="it.contract" class="tchip contract"><ChipParts :c="it.contract" /></span>
    <span v-if="it.tricks" class="tchip">{{ `NS ${it.tricks.ns} · EW ${it.tricks.ew}` }}</span>
    <span class="spacer" />
    <span class="tbtn" data-act="watch" :data-table="it.name">{{ it.watched ? 'Watching' : 'Watch' }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import ChipParts from './ChipParts.vue'
defineProps({ it: { type: Object, required: true } })
</script>
