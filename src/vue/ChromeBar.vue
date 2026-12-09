<template>
  <div :class="['bg-chrome', 'bg-abs', it.layout]" :style="box(it)">
    <div v-for="side in ['left', 'right']" :key="side" :class="['grp', side]">
      <template v-for="(p, i) in it[side]" :key="i">
        <span v-if="p.t === 'brand'" class="brand">{{ p.text }}</span>
        <span v-else-if="p.t === 'title'" class="title">
          <b>{{ p.text }}</b>
          <span v-if="p.sub" class="sub">{{ p.sub }}</span>
        </span>
        <span v-else-if="p.t === 'circles'" class="circles">
          <span v-if="p.label" class="clabel">{{ p.label }}</span>
          <i v-for="(m, mi) in p.marks" :key="mi" :class="['dot', m]" />
        </span>
        <span v-else-if="p.t === 'button'" :class="['btn', p.style || 'plain']">{{ p.text }}</span>
        <span v-else-if="p.t === 'badge'" :class="['badge', p.tone || 'info']">{{ p.text }}</span>
        <span v-else-if="p.t === 'url'" class="url">{{ p.text }}</span>
        <span v-else-if="p.t === 'avatar'" class="avatar">{{ p.text }}</span>
        <span v-else-if="p.t === 'tabs'" class="tabs">
          <span v-for="x in p.items" :key="x" :class="x === p.active ? 'tab on' : 'tab'">{{ x }}</span>
        </span>
        <span v-else />
      </template>
    </div>
  </div>
</template>

<script setup>
// App chrome: title, mastery circles, toolbar. Twin of renderChrome in src/js.
import { box } from '../core/index.js'
defineProps({ it: { type: Object, required: true } })
</script>
