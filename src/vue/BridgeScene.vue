<template>
  <div class="bg-outer" :style="{ width: `${plan.canvas.w * scale}px`, height: `${plan.canvas.h * scale}px`, overflow: 'hidden' }">
    <div :class="['bg-stage', { 'panel-bottom': plan.panel?.side === 'bottom' }]" :style="{ width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px`, transform: `scale(${scale})` }">
      <template v-for="(it, i) in plan.items" :key="i">
        <ChromeBar v-if="it.type === 'chrome'" :it="it" />
        <div v-else-if="it.type === 'desk'" class="bg-desk bg-abs" :style="box(it)" />
        <TileHead v-else-if="it.type === 'tilehead'" :it="it" />
        <div v-else-if="it.type === 'felt'" class="bg-felt bg-abs" :style="box(it)" />
        <div v-else-if="it.type === 'frame'" class="bg-frame bg-abs" :style="box(it)" />
        <template v-else-if="it.type === 'row'"><PlayingCard v-for="c in it.cards" :key="c.suit + c.rank" :card="c" /></template>
        <template v-else-if="it.type === 'side'"><PlayingCard v-for="c in it.cards" :key="c.suit + c.rank" :card="c" kind="bg-mini" /></template>
        <div v-else-if="it.type === 'backs'" class="bg-backs bg-abs" :style="box(it)" />
        <TextHand v-else-if="it.type === 'texthand'" :it="it" />
        <SeatLabel v-else-if="it.type === 'label'" :it="it" />
        <BidCard v-else-if="it.type === 'bid'" :it="it" />
        <TrickCard v-else-if="it.type === 'trick'" :it="it" />
        <BoardMarker v-else-if="it.type === 'board'" :it="it" />
        <TrickCounter v-else-if="it.type === 'counter'" :it="it" />
        <ContractChip v-else-if="it.type === 'chip'" :it="it" />
        <ResultBox v-else-if="it.type === 'result'" :it="it" />
        <AuctionPopup v-else-if="it.type === 'popup'" :it="it" />
      </template>
      <ScenePanel v-if="plan.panel" :panel="plan.panel" />
    </div>
  </div>
</template>

<script setup>
// Vue renderer: the twin of src/js/index.js. Same plan, same CSS classes.
import { computed } from 'vue'
import { buildPlan, box, fitScale } from '../core/index.js'
import PlayingCard from './PlayingCard.vue'
import SeatLabel from './SeatLabel.vue'
import BidCard from './BidCard.vue'
import TrickCard from './TrickCard.vue'
import BoardMarker from './BoardMarker.vue'
import TrickCounter from './TrickCounter.vue'
import ContractChip from './ContractChip.vue'
import ResultBox from './ResultBox.vue'
import ScenePanel from './ScenePanel.vue'
import ChromeBar from './ChromeBar.vue'
import TileHead from './TileHead.vue'
import TextHand from './TextHand.vue'
import AuctionPopup from './AuctionPopup.vue'

const props = defineProps({
  scene: { type: Object, required: true },
  layout: { type: String, default: 'wide' },
  orientation: { type: String, default: null },
  viewer: { type: String, default: null },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
})
const plan = computed(() => buildPlan(props.scene, { layout: props.layout, orientation: props.orientation || undefined, viewer: props.viewer || undefined }))
const scale = computed(() => (props.width ? fitScale(plan.value.canvas, props.width, props.height ?? Infinity) : 1))
</script>
