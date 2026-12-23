<script setup>
import DataTable from '@/components/DataTable.vue'
import { RUN_PAYSLIP_COLUMNS } from '@/utils/payslipDisplay.js'

const ROW_KEY = 'key'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
  emptyText: { type: String, default: '' },
})

const emit = defineEmits(['download', 'resend'])
</script>

<template>
  <DataTable :columns="RUN_PAYSLIP_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
    <template #cell-employee="{ row }">
      <span class="block font-semibold">{{ row.employeeName }}</span>
      <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
      <span v-if="row.departmentText" class="block text-xs text-ink-muted">{{ row.departmentText }}</span>
    </template>
    <template #cell-net="{ row }"><span class="whitespace-nowrap font-bold tabular-nums">{{ row.netText }}</span></template>
    <template #cell-file="{ row }">{{ row.fileText }}</template>
    <template #cell-status="{ row }">
      <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      <span v-if="row.statusReasonText" class="block text-xs text-ink-muted">{{ row.statusReasonText }}</span>
    </template>
    <template #cell-sent="{ row }"><span class="tabular-nums">{{ row.sentText }}</span></template>
    <template #actions="{ row }">
      <div class="flex flex-wrap justify-end gap-2">
        <button
          v-if="row.canDownload"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled"
          :aria-label="`Download payslip of ${row.employeeName}`"
          @click="emit('download', row)"
        >
          Download
        </button>
        <button
          v-if="row.canResend"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled"
          :aria-label="`Resend payslip to ${row.employeeName}`"
          @click="emit('resend', row)"
        >
          Resend
        </button>
      </div>
    </template>
  </DataTable>
</template>
