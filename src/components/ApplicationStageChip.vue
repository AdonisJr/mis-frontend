<script setup>
import { computed } from 'vue'
import { getStageChip } from '@/utils/applicationStageDisplay.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const props = defineProps({
  stage: { type: String, required: true },
})

const chip = computed(() => getStageChip(props.stage))
</script>

<template>
  <span :class="[CHIP_CLASS, chip.colorClass]">{{ chip.label }}</span>
</template>
