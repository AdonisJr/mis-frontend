<script setup>
import { computed } from 'vue'
import { getFinalPayDueChip } from '@/utils/finalPayDisplay.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const props = defineProps({
  finalPay: { type: Object, default: null },
})

const dueChip = computed(() => getFinalPayDueChip(props.finalPay))
</script>

<template>
  <span :class="[CHIP_CLASS, dueChip.colorClass]">{{ dueChip.label }}</span>
</template>
