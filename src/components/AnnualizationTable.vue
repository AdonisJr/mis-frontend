<script setup>
import DataTable from '@/components/DataTable.vue'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { ANNUALIZATION_COLUMNS } from '@/utils/annualizationDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No employees with approved runs in this year.'
const PREVIOUS_EMPLOYER_LABEL = 'Previous employer'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const MONEY_CELL_CLASS = 'block whitespace-nowrap text-right tabular-nums'
const LINK_CLASS =
  'font-mono text-xs font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['edit-previous-employer'])
</script>

<template>
  <DataTable :columns="ANNUALIZATION_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
    <template #cell-employee="{ row }">{{ row.employeeText }}</template>
    <template #cell-present_taxable_compensation="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.presentTaxableText }}</span></template>
    <template #cell-present_tax_withheld="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.presentWithheldText }}</span></template>
    <template #cell-previous_taxable_compensation="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.previousTaxableText }}</span></template>
    <template #cell-previous_tax_withheld="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.previousWithheldText }}</span></template>
    <template #cell-annual_taxable_compensation="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.annualTaxableText }}</span></template>
    <template #cell-annual_tax_due="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.annualTaxText }}</span></template>
    <template #cell-total_tax_withheld="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.totalWithheldText }}</span></template>
    <template #cell-adjustment="{ row }">
      <span :class="[CHIP_CLASS, row.adjustmentChip.colorClass]">{{ row.adjustmentChip.label }}</span>
      <span class="ml-2 whitespace-nowrap tabular-nums">{{ row.adjustmentChip.amountText }}</span>
    </template>
    <template #cell-status="{ row }">
      <div class="space-y-1">
        <span v-if="row.openRunsChip" :class="[CHIP_CLASS, row.openRunsChip.colorClass]">{{ row.openRunsChip.label }}</span>
        <span v-if="row.previousEmployerText" class="block text-xs text-ink-muted">{{ row.previousEmployerText }}</span>
        <RouterLink
          v-if="row.storedRunId !== null"
          :to="{ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(row.storedRunId) } }"
          :class="LINK_CLASS"
        >
          {{ row.storedText }}
        </RouterLink>
      </div>
    </template>
    <template #actions="{ row }">
      <button
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        :aria-label="`${PREVIOUS_EMPLOYER_LABEL} income for ${row.employeeText}`"
        @click="emit('edit-previous-employer', row.employee)"
      >
        {{ PREVIOUS_EMPLOYER_LABEL }}
      </button>
    </template>
  </DataTable>
</template>
