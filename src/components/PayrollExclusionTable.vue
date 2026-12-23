<script setup>
import DataTable from '@/components/DataTable.vue'
import { PAYROLL_EXCLUSION_COLUMNS } from '@/utils/payrollLineDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No employees are excluded.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, default: () => [] },
  canEdit: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['remove'])
</script>

<template>
  <DataTable :columns="PAYROLL_EXCLUSION_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT">
    <template #cell-employee="{ row }">{{ row.employeeName }}</template>
    <template #cell-entered_by="{ row }">{{ row.enteredBy }}</template>
    <template v-if="canEdit" #actions="{ row }">
      <div class="flex justify-end">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled" :aria-label="`Include ${row.employeeName} again`" @click="emit('remove', row.id)">
          Include again
        </button>
      </div>
    </template>
  </DataTable>
</template>
