<template>
  <div class="bg-panel bg-abs" :style="box(panel)">
    <template v-for="(b, bi) in panel.blocks" :key="bi">
      <h3 v-if="b.type === 'title'">{{ b.text }}</h3>
      <div v-else-if="b.type === 'text'" class="text">
        <p v-for="(para, pi) in b.paragraphs" :key="pi">{{ para }}</p>
      </div>
      <table v-else-if="b.type === 'auction'" class="auction">
        <tbody>
          <tr><th v-for="c in b.columns" :key="c">{{ c }}</th></tr>
          <tr v-for="(row, ri) in b.rows" :key="ri">
            <td v-for="i in 4" :key="i" :class="cellClass(row[i - 1])">{{ cellText(row[i - 1]) }}</td>
          </tr>
        </tbody>
      </table>
      <div v-else-if="b.type === 'biddingbox'" class="bg-bbox">
        <div class="rowb levels"><span v-for="l in b.levels" :key="l" :class="l < b.minLevel ? 'off' : null">{{ l }}</span></div>
        <div class="rowb strains"><span v-for="s in b.strains" :key="s.s" :class="s.red ? 'red' : null">{{ s.symbol }}</span></div>
        <div class="rowb calls"><span class="pass">Pass</span><span class="double">X</span><span class="redouble off">XX</span></div>
      </div>
      <div v-else />
    </template>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ panel: { type: Object, required: true } })
const cellClass = (c) => (c ? (c.kind === 'pass' ? 'pass' : c.red ? 'red' : null) : null)
const cellText = (c) => (c ? (c.kind === 'pass' ? 'Pass' : c.lines.join('')) : '')
</script>
