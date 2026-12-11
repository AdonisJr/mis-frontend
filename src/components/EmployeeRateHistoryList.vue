<script setup>
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatCurrentRate } from '@/utils/hrEmployeeDisplay.js'

const EMPTY_TEXT = 'No rate changes yet.'

defineProps({
  rateChanges: { type: Array, required: true },
})
</script>

<template>
  <p v-if="rateChanges.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
  <ul v-else class="divide-y divide-line rounded-md border border-line">
    <li v-for="rateChange in rateChanges" :key="rateChange.id" class="px-3 py-2 text-sm">
      <p class="flex flex-wrap items-baseline justify-between gap-2">
        <span class="font-semibold tabular-nums text-ink">
          {{ formatCurrentRate({ rate: rateChange.rate, pay_basis: rateChange.pay_basis }) }}
        </span>
        <span class="text-xs text-ink-muted tabular-nums">{{ formatDisplayDate(rateChange.effective_date) }}</span>
      </p>
      <p class="text-xs text-ink-muted">
        {{ rateChange.reason }}<span v-if="rateChange.approved_by"> · approved by {{ rateChange.approved_by }}</span>
        <span v-if="rateChange.recorded_by"> · recorded by {{ rateChange.recorded_by.name }}</span>
      </p>
    </li>
  </ul>
</template>
