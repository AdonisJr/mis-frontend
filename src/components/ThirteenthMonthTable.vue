<script setup>
import DataTable from '@/components/DataTable.vue'
import { THIRTEENTH_MONTH_COLUMNS } from '@/utils/thirteenthMonthDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No employees with approved runs in this year.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const MONEY_CELL_CLASS = 'block whitespace-nowrap text-right tabular-nums'

defineProps({
  rows: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
})
</script>

<template>
  <DataTable :columns="THIRTEENTH_MONTH_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
    <template #cell-employee="{ row }">{{ row.employeeText }}</template>
    <template #cell-hire_date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.hireDateText }}</span></template>
    <template #cell-eligibility="{ row }">
      <span :class="[CHIP_CLASS, row.eligibilityChip.colorClass]">{{ row.eligibilityChip.label }}</span>
    </template>
    <template #cell-basic_pay="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.basicPayText }}</span></template>
    <template #cell-basic_deductions="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.basicDeductionsText }}</span></template>
    <template #cell-thirteenth_month_basic="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.thirteenthMonthBasicText }}</span></template>
    <template #cell-entitlement="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.entitlementText }}</span></template>
    <template #cell-paid_to_date="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.paidToDateText }}</span></template>
    <template #cell-due="{ row }"><span :class="MONEY_CELL_CLASS" class="font-semibold">{{ row.dueText }}</span></template>
    <template #cell-exempt="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.exemptText }}</span></template>
    <template #cell-taxable="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.taxableText }}</span></template>
  </DataTable>
</template>
