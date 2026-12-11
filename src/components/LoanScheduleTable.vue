<script setup>
import { computed } from 'vue'
import DataTable from '@/components/DataTable.vue'
import { LOAN_SCHEDULE_COLUMNS, buildLoanScheduleRows } from '@/utils/loanAmortizationDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No remaining payments.'
const CAPPED_LABEL = 'Final (capped)'

const props = defineProps({
  loan: { type: Object, required: true },
})

const scheduleRows = computed(() => buildLoanScheduleRows(props.loan))
</script>

<template>
  <DataTable :columns="LOAN_SCHEDULE_COLUMNS" :rows="scheduleRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT">
    <template #cell-sequence="{ row }"><span class="tabular-nums">{{ row.sequence }}</span></template>
    <template #cell-amount="{ row }">
      <span class="whitespace-nowrap tabular-nums">{{ row.amountText }}</span>
      <span v-if="row.isCapped" class="ml-2 text-xs text-ink-muted">{{ CAPPED_LABEL }}</span>
    </template>
    <template #cell-balance_after="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.balanceAfterText }}</span></template>
  </DataTable>
</template>
