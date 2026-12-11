<script setup>
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

defineProps({
  cell: { type: Object, default: null },
})
</script>

<template>
  <span v-if="cell === null" class="text-ink-muted">{{ NO_VALUE_LABEL }}</span>
  <div v-else class="flex min-w-32 flex-col items-start gap-1">
    <span :class="[CHIP_CLASS, cell.statusChip.colorClass]">{{ cell.statusChip.label }}</span>
    <span class="text-xs tabular-nums text-ink">{{ cell.timeText }}</span>
    <div v-if="cell.flagChips.length > 0" class="flex flex-wrap gap-1">
      <span v-for="flagChip in cell.flagChips" :key="flagChip.label" :class="[CHIP_CLASS, flagChip.colorClass]">
        {{ flagChip.label }}
      </span>
    </div>
  </div>
</template>
