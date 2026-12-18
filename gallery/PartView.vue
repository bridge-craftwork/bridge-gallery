<template>
  <div :class="['g-part', plan.panel && 'panel']">
    <div v-if="renderer === 'js'" ref="host" />
    <div v-else class="bg-outer" :style="{ width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px`, overflow: 'hidden' }">
      <div class="bg-stage" :style="{ width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px` }">
        <SceneItem v-for="(it, i) in plan.items" :key="i" :it="it" />
        <ScenePanel v-if="plan.panel" :panel="plan.panel" />
      </div>
    </div>
  </div>
</template>

<script setup>
// One example from scenes/components.js, at scale 1, drawn by either renderer.
import { computed, onMounted, ref, watch } from 'vue'
import { renderPlan } from '../src/js/index.js'
import { ScenePanel } from '../src/vue/index.js'
import SceneItem from '../src/vue/SceneItem.vue'
import { examplePlan } from '../scenes/components.js'
import './part.css'

const props = defineProps({ example: { type: Object, required: true }, renderer: { type: String, default: 'vue' } })
const plan = computed(() => examplePlan(props.example))
const host = ref(null)
const draw = () => { if (host.value) renderPlan(host.value, plan.value) }
onMounted(draw)
watch(() => [props.example, props.renderer], draw, { flush: 'post' })
</script>
