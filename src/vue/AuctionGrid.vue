<template>
  <table class="auction">
    <tbody>
      <tr>
        <th v-for="c in g.columns" :key="c.seat" :class="c.side">
          <span class="seat">{{ c.seat }}</span>
          <span class="nm">{{ c.name }}</span>
        </th>
      </tr>
      <tr v-for="(row, ri) in g.rows" :key="ri">
        <td v-for="i in 4" :key="i" :class="cls(cell(row, i - 1))">{{ text(cell(row, i - 1)) }}</td>
      </tr>
    </tbody>
  </table>
</template>

<script setup>
// Twin of renderAuctionGrid in src/js.
const props = defineProps({ g: { type: Object, required: true } })
const cell = (row, i) => row[i] || { kind: 'empty', side: props.g.columns[i].side }
const cls = (c) => [c.side, c.kind === 'pass' && 'pass', c.kind === 'double' && 'dbl', c.kind === 'redouble' && 'rdbl', c.red && 'red'].filter(Boolean).join(' ')
const text = (c) => (c.kind === 'empty' ? '' : c.kind === 'pass' ? 'Pass' : c.lines.join(''))
</script>
