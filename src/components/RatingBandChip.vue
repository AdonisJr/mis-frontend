<script setup>
import { computed } from 'vue'
import { getRatingChip } from '@/utils/performanceReviewDisplay.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const props = defineProps({
  overallScore: { type: String, default: null },
  ratingLabel: { type: String, default: null },
})

const ratingChip = computed(() => getRatingChip(props.overallScore, props.ratingLabel))
</script>

<template>
  <span :class="[CHIP_CLASS, ratingChip.colorClass]">{{ ratingChip.label }}</span>
</template>
