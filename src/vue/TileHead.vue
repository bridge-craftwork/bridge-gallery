<template>
  <div :class="['bg-tilehead', 'bg-abs', { watched: it.watched, compact: it.compact, help: it.help, taken: it.takenOver }]" :style="box(it)" :data-table="it.name">
    <b>{{ it.name }}</b>
    <span v-if="it.status" :class="['tchip', it.status]">{{ it.status }}</span>
    <span v-if="it.contract" class="tchip contract"><ChipParts :c="it.contract" /></span>
    <span v-if="it.takenOver" class="tchip taken">You</span>
    <span v-if="it.diverged" class="tchip div">{{ `⚑ ${it.diverged}` }}</span>
    <span v-if="it.waiting" :class="['wait', it.waiting.level]">{{ `${it.waiting.seat} ${it.waiting.text}` }}</span>
    <span v-if="it.help" class="helpme">{{ `Help: ${it.help.name}` }}</span>
    <span class="spacer" />
    <span v-if="it.canBid" :class="['tbtn', { on: it.bidOpen }]" data-act="tilebid">Bid…</span>
    <span v-if="it.canClaim" class="tbtn" data-act="claim">Claim</span>
    <span class="tbtn icon" data-act="action" data-id="restart" title="Restart this deal">↺</span>
    <span class="tbtn icon" data-act="action" data-id="undo" title="Undo">↶</span>
    <span :class="['tbtn', 'icon', { on: it.menuOpen }]" data-act="tilemenu" title="More for this table">⋯</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import ChipParts from './ChipParts.vue'
defineProps({ it: { type: Object, required: true } })
</script>
