<template>
  <div :class="['bg-bbox', { waiting: b.waiting }]">
    <div class="rowb levels">
      <span
        v-for="l in b.levels"
        :key="l"
        :class="cx(l < b.minLevel && 'off', l === b.level && 'on')"
        :data-act="!b.waiting && l >= b.minLevel ? 'level' : null"
        :data-level="!b.waiting && l >= b.minLevel ? l : null"
      >{{ l }}</span>
    </div>
    <div class="rowb strains">
      <span
        v-for="s in b.strains"
        :key="s.s"
        :class="cx(s.red && 'red', s.off && 'off')"
        :data-act="!b.waiting && !s.off ? 'call' : null"
        :data-call="!b.waiting && !s.off ? s.call : null"
      >{{ s.level }}<span :class="s.nt ? 'nt' : null">{{ s.symbol }}</span></span>
    </div>
    <div class="rowb calls">
      <span class="pass" :data-act="!b.waiting ? 'call' : null" :data-call="!b.waiting ? 'P' : null">PASS</span>
      <span :class="cx('double', !b.canDouble && 'off')" :data-act="!b.waiting && b.canDouble ? 'call' : null" :data-call="!b.waiting && b.canDouble ? 'X' : null">X</span>
      <span :class="cx('redouble', !b.canRedouble && 'off')" :data-act="!b.waiting && b.canRedouble ? 'call' : null" :data-call="!b.waiting && b.canRedouble ? 'XX' : null">XX</span>
    </div>
  </div>
</template>

<script setup>
defineProps({ b: { type: Object, required: true } })
const cx = (...p) => p.filter(Boolean).join(' ') || null
</script>
