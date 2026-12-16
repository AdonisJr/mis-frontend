<script setup>
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const NONE_TEXT = 'None'

defineProps({
  chips: { type: Array, default: () => [] },
})
</script>

<template>
  <ul v-if="chips.length > 0" class="flex flex-wrap gap-1.5">
    <li v-for="chip in chips" :key="chip.key" :class="[CHIP_CLASS, chip.colorClass]">{{ chip.label }}</li>
  </ul>
  <span v-else class="text-xs text-ink-muted">{{ NONE_TEXT }}</span>
</template>
