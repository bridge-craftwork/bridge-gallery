<template>
  <div :class="['bg-tilehead', 'bg-abs', { watched: it.watched, compact: it.compact, help: it.help, taken: it.takenOver, jumped: it.jumped }]" :style="box(it)" :data-table="it.name">
    <span class="lhs">
      <b>{{ it.name }}</b>
      <span v-if="it.status" :class="['tchip', it.status]">{{ it.statusText || it.status }}</span>
      <span v-if="it.contract" :class="['tchip', 'contract', 'click', { on: it.auctionOpen }]" data-act="tileauction" :data-tip="it.auctionOpen ? 'Back to the trick' : 'Show the auction'" :aria-label="it.auctionOpen ? 'Back to the trick' : 'Show the auction'"><ChipParts :c="it.contract" /></span>
      <span v-if="it.takenOver && !it.compact" class="tchip taken">You</span>
      <span v-if="it.help" :class="['helpme', { planned: it.planned?.help }]">{{ it.compact ? 'Help!' : `Help: ${it.help.name}` }}</span>
      <span v-if="it.waiting" :class="['wait', it.waiting.level]">{{ `${it.waiting.seat} ${it.waiting.text}` }}</span>
      <span v-if="it.diverged" class="tchip div">{{ `⚑ ${it.diverged}` }}</span>
    </span>
    <span class="rhs">
      <span v-if="it.bots" :class="['tbtn', 'bots', { stopped: it.bots === 'stop', local: it.botsLocal }]" data-act="action" data-id="table-bots" :data-tip="it.bots === 'stop' ? 'Start this table’s bots' : 'Stop this table’s bots'" :aria-label="it.bots === 'stop' ? 'Start this table’s bots' : 'Stop this table’s bots'">{{ it.bots === 'stop' ? '▶ Bots' : '⏸ Bots' }}</span>
      <span v-if="it.canBid" :class="['tbtn', { on: it.bidOpen, planned: it.planned?.bid }]" data-act="tilebid">Bid…</span>
      <span v-if="it.canClaim" :class="['tbtn', { planned: it.planned?.claim }]" data-act="claim">Claim</span>
      <span v-if="!it.noDeal" :class="['tbtn', 'icon', { planned: it.planned?.restart }]" data-act="action" data-id="restart" data-tip="Restart this deal" aria-label="Restart this deal">↺</span>
      <span v-if="!it.noDeal" :class="['tbtn', 'icon', { planned: it.planned?.undo }]" data-act="action" data-id="undo" data-tip="Undo the last call or card" aria-label="Undo the last call or card">↶</span>
      <span :class="['tbtn', 'icon', { on: it.menuOpen }]" data-act="tilemenu" data-tip="More for this table" aria-label="More for this table">⋯</span>
    </span>
  </div>
</template>

<script setup>
// A console table's header strip. Twin of renderTileHead in src/js.
import { box } from '../core/index.js'
import ChipParts from './ChipParts.vue'
defineProps({ it: { type: Object, required: true } })
</script>
