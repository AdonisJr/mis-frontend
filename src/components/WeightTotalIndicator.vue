<script setup>
import { computed } from 'vue'
import { WEIGHT_TOTAL_HUNDREDTHS } from '@/utils/performanceScore.js'
import { formatCentsAsAmount } from '@/utils/moneyDisplay.js'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums'
const SUCCESS_CLASS = 'bg-success-soft text-success'
const WARNING_CLASS = 'bg-warning-soft text-warning'
const DANGER_CLASS = 'bg-danger-soft text-danger'
const WARNING_TEXT = 'Weights must total 100.'
const DANGER_TEXT = 'Fix the invalid weights.'
const TEXT_SEPARATOR = ' · '
const TARGET_TEXT = formatCentsAsAmount(WEIGHT_TOTAL_HUNDREDTHS)

const props = defineProps({
  totalHundredths: { type: Number, default: null },
})

const isInvalid = computed(() => props.totalHundredths === null)
const isBalanced = computed(() => props.totalHundredths === WEIGHT_TOTAL_HUNDREDTHS)
const totalText = computed(() => `Total ${formatCentsAsAmount(props.totalHundredths)} / ${TARGET_TEXT}`)
const chipClass = computed(() => {
  if (isInvalid.value) return DANGER_CLASS
  return isBalanced.value ? SUCCESS_CLASS : WARNING_CLASS
})
const chipText = computed(() => {
  if (isInvalid.value) return DANGER_TEXT
  return isBalanced.value ? totalText.value : `${totalText.value}${TEXT_SEPARATOR}${WARNING_TEXT}`
})
</script>

<template>
  <p aria-live="polite">
    <span :class="[CHIP_CLASS, chipClass]">{{ chipText }}</span>
  </p>
</template>
