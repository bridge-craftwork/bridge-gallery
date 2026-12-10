<template>
  <div
    :class="[kind, 'bg-abs', { red: card.red, playable: card.playable, dim: card.dim }]"
    :style="box(card)"
    :data-act="card.playable ? 'card' : null"
    :data-card="card.playable ? card.code : null"
    :data-seat="card.playable ? card.seat : null"
    :data-table="card.playable ? card.table : null"
  >
    <div class="bg-idx" :style="{ width: `${card.iw}px`, fontSize: `${card.font}px` }">
      <span class="r">{{ card.rank }}</span>
      <span class="s">{{ card.symbol }}</span>
    </div>
    <span v-if="card.tag" :class="cx('tag', card.tag.lead && 'lead', card.tag.win && 'win', card.tag.diverged && 'div')">{{ card.tag.n }}</span>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ card: { type: Object, required: true }, kind: { type: String, default: 'bg-card' } })
const cx = (...p) => p.filter(Boolean).join(' ')
</script>
