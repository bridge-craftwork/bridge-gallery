<template>
  <div :class="[kind, 'bg-abs', { red: card.red, playable: card.playable }]" :style="box(card)" :data-card="card.suit + card.rank">
    <div class="bg-idx" :style="{ width: `${card.iw}px`, fontSize: `${font}px` }">
      <span class="r">{{ card.rank }}</span>
      <span class="s">{{ card.symbol }}</span>
    </div>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ card: { type: Object, required: true }, font: { type: Number, required: true }, kind: { type: String, default: 'bg-card' } })
</script>
