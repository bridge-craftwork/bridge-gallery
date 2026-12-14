<template>
  <input ref="el" class="abinput" type="text" :placeholder="placeholder" :maxlength="max" :data-key="name">
</template>

<script setup>
// A line to type in. What's typed lives in the input itself, not the plan, so a
// redraw (a new answer arriving at the console) doesn't wipe it; the panel
// remounts it, empty, when the block's `reset` changes.
import { onMounted, ref } from 'vue'
const props = defineProps({ value: { type: String, default: '' }, placeholder: { type: String, default: '' }, max: { type: Number, default: 200 }, name: { type: String, default: 'answer' } })
const el = ref(null)
onMounted(() => { el.value.value = props.value || '' })
</script>
