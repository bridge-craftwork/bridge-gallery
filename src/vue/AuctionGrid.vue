<template>
  <table :class="['auction', { compact, tiny }]">
    <tbody>
      <tr>
        <th v-for="c in g.columns" :key="c.seat" :class="c.side">
          <span class="seat">{{ c.seat }}</span>
          <span class="nm">{{ c.name }}</span>
        </th>
      </tr>
      <tr v-for="(row, ri) in g.rows" :key="ri">
        <td v-for="i in 4" :key="i" :class="cls(cell(row, i - 1))" :data-act="cell(row, i - 1).info != null ? 'callinfo' : null" :data-value="cell(row, i - 1).info != null ? cell(row, i - 1).info : null" :data-tip="cell(row, i - 1).tip || null" :aria-label="cell(row, i - 1).tip || null">{{ text(cell(row, i - 1)) }}<span v-if="cell(row, i - 1).source" class="src">{{ cell(row, i - 1).source }}</span><span v-if="cell(row, i - 1).bba" class="bba">{{ `BBA ${cell(row, i - 1).bba}` }}</span></td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
// Twin of renderAuctionGrid in src/js.
const props = defineProps({ g: { type: Object, required: true }, compact: { type: Boolean, default: false }, tiny: { type: Boolean, default: false } })
const cell = (row, i) => row[i] || { kind: 'empty', side: props.g.columns[i].side }
const cls = (c) => [c.side, c.kind === 'empty' && 'empty', c.kind === 'pass' && 'pass', c.kind === 'double' && 'dbl', c.kind === 'redouble' && 'rdbl', c.red && 'red', c.diverged && 'div', c.kind === 'next' && 'next', c.alert && 'alert', c.info != null && 'info'].filter(Boolean).join(' ')
const text = (c) => (c.kind === 'empty' ? '' : c.kind === 'next' ? '?' : c.kind === 'pass' ? 'Pass' : c.lines.join(''))
</script>
