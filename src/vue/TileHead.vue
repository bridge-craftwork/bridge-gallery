<template>
  <div :class="['bg-tilehead', 'bg-abs', { watched: it.watched, compact: it.compact }]" :style="box(it)" :data-table="it.name">
    <b>{{ it.name }}</b>
    <span v-if="it.board" class="tchip board">{{ `Bd ${it.board}` }}</span>
    <span v-if="it.status" :class="['tchip', it.status]">{{ it.status }}</span>
    <span v-if="it.contract" class="tchip contract"><ChipParts :c="it.contract" /></span>
    <span v-if="it.tricks" class="tchip">{{ it.short ? `${it.tricks.ns}–${it.tricks.ew}` : `NS ${it.tricks.ns} · EW ${it.tricks.ew}` }}</span>
    <span v-if="it.diverged" class="tchip div">{{ `⚑ ${it.diverged}` }}</span>
    <span v-if="it.waiting" :class="['wait', it.waiting.level]">{{ `${it.waiting.seat} ${it.waiting.text}` }}</span>
    <span class="spacer" />
    <span v-if="it.canBid" :class="['tbtn', { on: it.bidOpen }]" data-act="tilebid">Bid…</span>
    <span v-if="it.canClaim" class="tbtn" data-act="claim">Claim</span>
    <span class="tbtn" data-act="action" data-id="undo">{{ it.compact ? '↶' : 'Undo' }}</span>
    <span class="tbtn" data-act="watch">{{ it.compact ? '⤢' : it.watched ? 'Watching' : 'Watch' }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import ChipParts from './ChipParts.vue'
defineProps({ it: { type: Object, required: true } })
</script>
