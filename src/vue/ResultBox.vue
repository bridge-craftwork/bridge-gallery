<template>
  <div class="bg-result bg-abs" :style="box(it, { fontSize: `${it.font}px` })">
    <div class="c">{{ it.contract.level }}<span :class="it.contract.red ? 'red' : null">{{ it.contract.strain }}</span>{{ ` ${it.contract.declarer}` }}</div>
    <div class="t">{{ it.text }}</div>
  </div>
</template>

<script setup>
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
