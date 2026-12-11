<script setup>
import { computed } from 'vue'
import DataTable from '@/components/DataTable.vue'
import { LOAN_PAYMENT_COLUMNS, buildLoanPaymentRows } from '@/utils/loanAmortizationDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No payments yet.'

const props = defineProps({
  loan: { type: Object, required: true },
})

const paymentRows = computed(() => buildLoanPaymentRows(props.loan))
</script>

<template>
  <DataTable :columns="LOAN_PAYMENT_COLUMNS" :rows="paymentRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT">
    <template #cell-date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.dateText }}</span></template>
    <template #cell-source="{ row }">{{ row.sourceText }}</template>
    <template #cell-amount="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.amountText }}</span></template>
    <template #cell-reason="{ row }">{{ row.reasonText }}</template>
    <template #cell-recorded_by="{ row }">{{ row.recordedByText }}</template>
  </DataTable>
</template>
