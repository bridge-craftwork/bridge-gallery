<template>
  <ChromeBar v-if="it.type === 'chrome'" :it="it" />
  <div v-else-if="it.type === 'tilebody'" class="bg-tilebody bg-abs" :style="box(it)" :data-table="it.table" />
  <div v-else-if="it.type === 'grid'" class="bg-gridbox bg-abs" :style="box(it)" :data-table="it.table">
    <AuctionGrid :g="it.grid" compact :tiny="!!it.tiny" />
  </div>
  <div v-else-if="it.type === 'bbox'" class="bg-abs" :style="box({ x: it.x, y: it.y }, { zIndex: 45, transform: `scale(${it.scale ?? 1})`, transformOrigin: '0 0' })" :data-table="it.table">
    <BiddingBox :b="it" />
  </div>
  <TileHead v-else-if="it.type === 'tilehead'" :it="it" />
  <TableMenu v-else-if="it.type === 'menu'" :it="it" />
  <div v-else-if="it.type === 'boardgrid'" class="bg-boardgrid bg-abs" :style="box({ x: it.x, y: it.y, w: it.w })">
    <span v-for="n in it.total" :key="n" :class="['bn', { on: n === it.current }]" data-act="board" :data-n="n">{{ n }}</span>
  </div>
  <div v-else-if="it.type === 'felt'" class="bg-felt bg-abs" :style="box(it)" />
  <div v-else-if="it.type === 'frame'" class="bg-frame bg-abs" :style="box(it)" />
  <template v-else-if="it.type === 'row'"><PlayingCard v-for="c in it.cards" :key="c.suit + c.rank" :card="c" /></template>
  <template v-else-if="it.type === 'side'"><PlayingCard v-for="c in it.cards" :key="c.suit + c.rank" :card="c" kind="bg-mini" /></template>
  <div v-else-if="it.type === 'backs'" :class="['bg-backs', 'bg-abs', { decl: it.declRole, dummy: it.dummyRole }, it.side]" :style="box(it, it.font ? { fontSize: `${it.font}px` } : null)">
    <span v-if="it.role" class="btag">
      <b>{{ it.role }}</b>
      <span v-if="it.who" class="who">{{ it.who }}</span>
    </span>
  </div>
  <TextHand v-else-if="it.type === 'texthand'" :it="it" />
  <SeatLabel v-else-if="it.type === 'label'" :it="it" />
  <BidCard v-else-if="it.type === 'bid'" :it="it" />
  <TrickCard v-else-if="it.type === 'trick'" :it="it" />
  <div v-else-if="it.type === 'turn'" class="bg-turn bg-abs" :style="box(it, { fontSize: `${it.font}px`, zIndex: it.z })">{{ it.text }}</div>
  <div v-else-if="it.type === 'lastlabel'" class="bg-lastlabel bg-abs" :style="box(it, { fontSize: `${it.font}px`, zIndex: it.z })" data-act="lasttrick" :data-value="it.value">
    <b>{{ it.title }}</b>
    <span>{{ it.sub }}</span>
  </div>
  <BoardMarker v-else-if="it.type === 'board'" :it="it" />
  <TrickCounter v-else-if="it.type === 'counter'" :it="it" />
  <ContractChip v-else-if="it.type === 'chip'" :it="it" />
  <ResultBox v-else-if="it.type === 'result'" :it="it" />
  <AuctionPopup v-else-if="it.type === 'popup'" :it="it" />
  <div v-else-if="it.type === 'page'" class="bg-pagebg bg-abs" :style="box(it)">
    <div class="bg-page bg-abs" :style="box(it.sheet)">
      <h2>{{ it.title }}</h2>
      <p v-for="(l, li) in it.lines" :key="li">{{ l }}</p>
    </div>
  </div>
</template>

<script setup>
// One plan item. The twin of the ITEM table in src/js/index.js.
import { box } from '../core/index.js'
import PlayingCard from './PlayingCard.vue'
import SeatLabel from './SeatLabel.vue'
import BidCard from './BidCard.vue'
import TrickCard from './TrickCard.vue'
import BoardMarker from './BoardMarker.vue'
import TrickCounter from './TrickCounter.vue'
import ContractChip from './ContractChip.vue'
import ResultBox from './ResultBox.vue'
import ChromeBar from './ChromeBar.vue'
import TileHead from './TileHead.vue'
import TableMenu from './TableMenu.vue'
import TextHand from './TextHand.vue'
import AuctionPopup from './AuctionPopup.vue'
import AuctionGrid from './AuctionGrid.vue'
import BiddingBox from './BiddingBox.vue'
defineProps({ it: { type: Object, required: true } })
</script>
