<script setup>
import { formatDisplayDate } from '@/utils/dateDisplay.js'

const EMPTY_TEXT = 'No work schedule assigned.'
const CURRENT_LABEL = 'Current'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold bg-success-soft text-success'

defineProps({
  assignments: { type: Array, required: true },
  currentAssignmentId: { type: Number, default: null },
})
</script>

<template>
  <p v-if="assignments.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="divide-y divide-line rounded-md border border-line">
    <li v-for="assignment in assignments" :key="assignment.id" class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
      <span class="font-semibold text-ink">{{ assignment.work_schedule.name }}</span>
      <span class="flex items-center gap-2 tabular-nums text-ink-muted">
        Effective {{ formatDisplayDate(assignment.effective_from) }}
        <span v-if="assignment.id === currentAssignmentId" :class="CHIP_CLASS">{{ CURRENT_LABEL }}</span>
      </span>
    </li>
  </ul>
</template>
