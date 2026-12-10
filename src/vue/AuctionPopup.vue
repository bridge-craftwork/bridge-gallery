<template>
  <div class="bg-popup bg-abs" :style="box(it)">
    <div class="ptitle">Auction</div>
    <AuctionGrid :g="it.grid" />
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
import AuctionGrid from './AuctionGrid.vue'
defineProps({ it: { type: Object, required: true } })
</script>
