<script setup>
import DataTable from '@/components/DataTable.vue'
import { PAYROLL_ADJUSTMENT_COLUMNS } from '@/utils/payrollLineDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No adjustments entered.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, default: () => [] },
  canEdit: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'remove'])
</script>

<template>
  <DataTable :columns="PAYROLL_ADJUSTMENT_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT">
    <template #cell-employee="{ row }">{{ row.employeeName }}</template>
    <template #cell-type="{ row }">{{ row.typeText }}</template>
    <template #cell-amount="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.amountText }}</span></template>
    <template #cell-entered_by="{ row }">{{ row.enteredBy }}</template>
    <template v-if="canEdit" #actions="{ row }">
      <div class="flex justify-end gap-2">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled" :aria-label="`Edit the adjustment of ${row.employeeName}`" @click="emit('edit', row.id)">Edit</button>
        <button
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          class="text-danger"
          :disabled="isDisabled"
          :aria-label="`Remove the adjustment of ${row.employeeName}`"
          @click="emit('remove', row.id)"
        >
          Remove
        </button>
      </div>
    </template>
  </DataTable>
</template>
