<template>
  <span class="level">{{ c.level }}</span>
  <span :class="['strain', { red: c.red, nt: c.nt }]">{{ c.strain }}</span>
  <span v-if="c.doubled" class="dbl">{{ c.doubled }}</span>
  <span class="decl">{{ c.declarer }}</span>
</template>

<script setup>
defineProps({ c: { type: Object, required: true } })
</script>
