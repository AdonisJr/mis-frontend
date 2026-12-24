<script setup>
import { Download, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { formatContractPeriod, formatFileCell } from '@/utils/employeeFileDisplay.js'
import { getOptionLabel, EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const ROW_KEY = 'id'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, required: true },
  columns: { type: Array, required: true },
  emptyText: { type: String, default: 'No files yet.' },
  isBusy: { type: Boolean, default: false },
  isLoading: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: true },
})

const emit = defineEmits(['download', 'delete'])

function formatDate(isoDate) {
  return isoDate ? formatDisplayDate(isoDate) : NO_VALUE_LABEL
}
</script>

<template>
  <DataTable :columns="columns" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
    <template #cell-document_type="{ row }">{{ row.document_type?.name ?? NO_VALUE_LABEL }}</template>
    <template #cell-issue_date="{ value }">{{ formatDate(value) }}</template>
    <template #cell-expiry_date="{ value }">{{ formatDate(value) }}</template>
    <template #cell-remarks="{ value }">{{ value ?? NO_VALUE_LABEL }}</template>
    <template #cell-contract_type="{ value }">{{ getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, value) }}</template>
    <template #cell-period="{ row }">{{ formatContractPeriod(row) }}</template>
    <template #cell-position="{ row }">{{ row.position?.title ?? NO_VALUE_LABEL }}</template>
    <template #cell-rate_at_signing="{ value }"><span class="tabular-nums">{{ formatPeso(value) }}</span></template>
    <template #cell-file="{ row }">
      <span class="block max-w-60 truncate" :title="row.file_name">{{ formatFileCell(row) }}</span>
    </template>
    <template #actions="{ row }">
      <div class="flex justify-end gap-2">
        <button
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          class="text-ink"
          :aria-label="`Download ${row.file_name}`"
          :disabled="isBusy"
          @click="emit('download', row)"
        >
          <Download :size="16" aria-hidden="true" />
          <span class="hidden sm:inline">Download</span>
        </button>
        <button
          v-if="canDelete"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          class="text-danger"
          :aria-label="`Delete ${row.file_name}`"
          :disabled="isBusy"
          @click="emit('delete', row)"
        >
          <Trash2 :size="16" aria-hidden="true" />
          <span class="hidden sm:inline">Delete</span>
        </button>
      </div>
    </template>
  </DataTable>
</template>
