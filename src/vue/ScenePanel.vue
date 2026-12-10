<template>
  <div class="bg-panel bg-abs" :style="box(panel)">
    <template v-for="(b, bi) in panel.blocks" :key="bi">
      <h3 v-if="b.type === 'title'">{{ b.text }}</h3>
      <div v-else-if="b.type === 'callout'" class="callout">{{ b.text }}</div>
      <div v-else-if="b.type === 'text'" class="text">
        <p v-for="(para, pi) in b.paragraphs" :key="pi">{{ para }}</p>
      </div>
      <div v-else-if="b.type === 'list'" class="list">
        <div v-for="(line, li) in b.lines" :key="li" class="li">{{ line }}</div>
      </div>
      <AuctionGrid v-else-if="b.type === 'auction'" :g="b" />
      <BiddingBox v-else-if="b.type === 'biddingbox'" :b="b" />
      <div v-else />
    </template>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import AuctionGrid from './AuctionGrid.vue'
import BiddingBox from './BiddingBox.vue'
defineProps({ panel: { type: Object, required: true } })
</script>
