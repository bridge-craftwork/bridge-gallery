<template>
  <div :class="['bg-texthand', 'bg-abs', { right: it.alignRight, rich: it.rich, inline: it.inline }]" :style="box(it, { fontSize: `${it.font}px`, lineHeight: `${it.lh}px` })">
    <div v-for="(l, i) in it.lines" :key="i" class="ln">
      <span :class="['s', { red: l.red }]">{{ l.symbol }}</span>
      <span v-if="typeof l.ranks === 'string'" class="rk">{{ l.ranks }}</span>
      <template v-else>
        <span
          v-for="r in l.ranks"
          :key="r.code"
          :class="cx('rk', r.played && 'played', r.playable && 'playable', r.diverged && 'div', r.current && 'cur', r.focus && 'focus')"
          :data-act="r.playable ? 'card' : r.played ? 'trick' : null"
          :data-card="r.playable ? r.code : null"
          :data-seat="r.playable ? it.seat : null"
          :data-n="!r.playable && r.played ? r.trick : null"
          :data-table="r.playable || r.played ? it.table : null"
        >{{ r.rank }}<sup v-if="r.played" :class="cx(r.lead && 'lead', r.win && 'win') || null">{{ r.trick }}</sup></span>
      </template>
    </div>
  </div>
</template>

<script setup>
// A hand as four lines of text. Twin of renderTextHand in src/js.
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
const cx = (...p) => p.filter(Boolean).join(' ')
</script>
