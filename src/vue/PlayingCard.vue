<template>
  <div
    :class="[kind, 'bg-abs', { red: card.red, playable: card.playable, dim: card.dim, cur: card.tag?.current, focus: card.tag?.focus, led: !!(card.tag?.focus && card.tag?.lead), won: !!(card.tag?.focus && card.tag?.win) }]"
    :style="box(card)"
    :data-act="card.playable ? 'card' : card.tag ? 'trick' : null"
    :data-card="card.playable ? card.code : null"
    :data-seat="card.playable ? card.seat : null"
    :data-n="!card.playable && card.tag ? card.tag.n : null"
    :data-table="card.playable || card.tag ? card.table : null"
  >
    <div class="bg-idx" :style="{ width: `${card.iw}px`, fontSize: `${card.font}px` }">
      <span class="r">{{ card.rank }}</span>
      <span class="s">{{ card.symbol }}</span>
    </div>
    <span v-if="card.tag" :class="cx('tag', card.tag.lead && 'lead', card.tag.win && 'win', card.tag.diverged && 'div', card.tag.at)" :style="card.tag.top != null ? { top: `${card.tag.top}px`, bottom: 'auto' } : null">{{ card.tag.n }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ card: { type: Object, required: true }, kind: { type: String, default: 'bg-card' } })
const cx = (...p) => p.filter(Boolean).join(' ')
</script>
