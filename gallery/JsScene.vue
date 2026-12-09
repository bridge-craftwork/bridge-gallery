<template><div ref="host" /></template>

<script setup>
// Hosts the plain-JS renderer inside the gallery, so both implementations sit side by side.
import { onMounted, ref, watch } from 'vue'
import { renderScene } from '../src/js/index.js'

const props = defineProps({ scene: Object, layout: String, viewer: String, width: Number, height: Number })
const host = ref(null)
const draw = () => host.value && renderScene(host.value, props.scene, { layout: props.layout, viewer: props.viewer || undefined, width: props.width, height: props.height })
onMounted(draw)
watch(() => [props.scene, props.layout, props.viewer, props.width, props.height], draw)
</script>
