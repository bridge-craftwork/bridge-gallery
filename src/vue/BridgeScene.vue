<template>
  <div ref="root" class="bg-outer" :style="{ width: `${plan.canvas.w * scale}px`, height: `${plan.canvas.h * scale}px`, overflow: 'hidden' }">
    <div :class="['bg-stage', { 'panel-bottom': plan.panel?.side === 'bottom' }]" @click="onClick" @keydown="onKey" :style="{ width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px`, transform: `scale(${scale})` }">
      <template v-for="(it, i) in stageItems" :key="i">
        <div v-if="it.type === 'desk'" class="bg-desk bg-abs" :style="box(it)">
          <div class="bg-desk-inner" :style="{ height: `${it.contentH}px` }">
            <SceneItem v-for="(d, di) in deskItems" :key="di" :it="d" />
          </div>
        </div>
        <SceneItem v-else :it="it" />
      </template>
      <ScenePanel v-if="plan.panel" :panel="plan.panel" />
    </div>
  </div>
</template>

<script setup>
// Vue renderer: the twin of src/js/index.js. Same plan, same CSS classes.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { buildPlan, box, eventFrom, fitScale, seatDrag, uiAfter, uiReduce } from '../core/index.js'
import ScenePanel from './ScenePanel.vue'
import SceneItem from './SceneItem.vue'

const props = defineProps({
  scene: { type: Object, required: true },
  layout: { type: String, default: 'wide' },
  orientation: { type: String, default: null },
  viewer: { type: String, default: null },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
  interactive: { type: Boolean, default: false },
  humanSeats: { type: Array, default: null },
})
// Events: see src/core/events.js. `event` carries every one; the named ones are for convenience.
const emit = defineEmits(['event', 'card', 'call', 'action', 'board', 'mode', 'watch', 'seat', 'seatmove'])
const ui = ref({})
watch(() => props.scene, () => { ui.value = { ...ui.value, level: null } })
const plan = computed(() => buildPlan(props.scene, {
  layout: props.layout, orientation: props.orientation || undefined, viewer: props.viewer || undefined,
  interactive: props.interactive, humanSeats: props.humanSeats || undefined, ui: ui.value,
}))
function onClick(e) {
  const ev = eventFrom(e.target, e.currentTarget)
  if (!ev) return
  const next = uiReduce(ui.value, ev)
  if (next) { ui.value = next; return }
  ui.value = uiAfter(ui.value)
  emit('event', ev)
  emit(ev.type, ev)
}
// Enter in a line of text presses its first button
function onKey(e) {
  if (e.key !== 'Enter' || !e.target.closest?.('.answerbox')) return
  const btn = e.target.closest('.answerbox').querySelector('[data-act="send"]')
  if (btn) { e.preventDefault(); onClick({ target: btn, currentTarget: e.currentTarget }) }
}
const root = ref(null)
// people dragged between seats (the console)
let stopDrag = null
onMounted(() => { stopDrag = seatDrag(root.value, (ev) => { emit('event', ev); emit(ev.type, ev) }) })
onBeforeUnmount(() => stopDrag?.())
// a jump from the console's status grid scrolls the desk to that table
watch(() => plan.value.meta?.deskScroll, async (v) => {
  if (v == null) return
  await nextTick()
  const d = root.value?.querySelector('.bg-desk')
  if (d) d.scrollTop = v
})
const stageItems = computed(() => plan.value.items.filter((i) => !i.inDesk))
const deskItems = computed(() => plan.value.items.filter((i) => i.inDesk))
const scale = computed(() => (props.width ? fitScale(plan.value.canvas, props.width, props.height ?? Infinity) : 1))
</script>
