<script setup>
import DataTable from '@/components/DataTable.vue'
import PayrollFlagChips from '@/components/PayrollFlagChips.vue'
import { PAYROLL_LINE_COLUMNS } from '@/utils/payrollLineDisplay.js'

const ROW_KEY = 'key'
const PAID_CHIP_CLASS = 'rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, default: () => [] },
  canEdit: { type: Boolean, default: false },
  canRecompute: { type: Boolean, default: false },
  canRecordPayment: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
  emptyText: { type: String, default: '' },
})

const emit = defineEmits(['view', 'recompute', 'adjust', 'exclude', 'pay'])
</script>

<template>
  <DataTable :columns="PAYROLL_LINE_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText">
    <template #cell-employee="{ row }">
      <span class="block font-semibold">{{ row.employeeName }}</span>
      <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
      <span v-if="row.departmentText" class="block text-xs text-ink-muted">{{ row.departmentText }}</span>
    </template>
    <template #cell-gross="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.grossText }}</span></template>
    <template #cell-shares="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.sharesText }}</span></template>
    <template #cell-tax="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.taxText }}</span></template>
    <template #cell-deductions="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.deductionsText }}</span></template>
    <template #cell-net="{ row }"><span class="whitespace-nowrap font-bold tabular-nums">{{ row.netText }}</span></template>
    <template #cell-payment="{ row }">
      <span class="block">{{ row.paymentText }}</span>
      <span v-if="row.isPaid" :class="PAID_CHIP_CLASS" :title="row.paidText">Paid</span>
    </template>
    <template #cell-previous="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.previousText }}</span></template>
    <template #cell-flags="{ row }"><PayrollFlagChips :chips="row.flagChips" /></template>
    <template #actions="{ row }">
      <div class="flex flex-wrap justify-end gap-2">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="`Details of ${row.employeeName}`" @click="emit('view', row)">Details</button>
        <button
          v-if="canRecordPayment && row.canMarkPaid"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled"
          :aria-label="`Mark ${row.employeeName} paid`"
          @click="emit('pay', row)"
        >
          Mark paid
        </button>
        <button
          v-if="canRecompute"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled"
          :aria-label="`Recompute ${row.employeeName}`"
          @click="emit('recompute', row)"
        >
          Recompute
        </button>
        <button
          v-if="canEdit"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled"
          :aria-label="`Adjust ${row.employeeName}`"
          @click="emit('adjust', row)"
        >
          Adjust
        </button>
        <button
          v-if="canEdit"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          class="text-danger"
          :disabled="isDisabled"
          :aria-label="`Exclude ${row.employeeName}`"
          @click="emit('exclude', row)"
        >
          Exclude
        </button>
      </div>
    </template>
  </DataTable>
</template>
