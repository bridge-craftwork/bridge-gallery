<template>
  <div class="bg-bbox">
    <div class="rowb levels">
      <span v-for="l in b.levels" :key="l" :class="cx(l < b.minLevel && 'off', l === b.level && 'on')">{{ l }}</span>
    </div>
    <div class="rowb strains">
      <span v-for="s in b.strains" :key="s.s" :class="cx(s.red && 'red', s.off && 'off')">{{ s.level }}<span :class="s.nt ? 'nt' : null">{{ s.symbol }}</span></span>
    </div>
    <div class="rowb calls">
      <span class="pass">PASS</span>
      <span :class="cx('double', !b.canDouble && 'off')">X</span>
      <span :class="cx('redouble', !b.canRedouble && 'off')">XX</span>
    </div>
  </div>
</template>

<script setup>
defineProps({ b: { type: Object, required: true } })
const cx = (...p) => p.filter(Boolean).join(' ') || null
</script>
