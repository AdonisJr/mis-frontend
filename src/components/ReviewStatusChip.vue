<script setup>
import { computed } from 'vue'
import { getReviewStatusChip } from '@/utils/performanceReviewDisplay.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const props = defineProps({
  status: { type: String, required: true },
})

const statusChip = computed(() => getReviewStatusChip(props.status))
</script>

<template>
  <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
</template>
