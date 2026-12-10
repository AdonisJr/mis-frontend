<script setup>
import { formatIncompleteBadge, isIncompleteCount } from '@/utils/studentRequirementDisplay.js'

defineProps({
  count: { type: Number, default: 0 },
})
</script>

<template>
  <span
    v-if="isIncompleteCount(count)"
    class="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning whitespace-nowrap"
  >
    {{ formatIncompleteBadge(count) }}
  </span>
</template>
