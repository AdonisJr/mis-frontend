<script setup>
import { Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import { PAY_PERIOD_COLUMNS } from '@/utils/payPeriodDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No periods for this year. Generate them.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, required: true },
  isLoading: { type: Boolean, default: false },
  isBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['delete'])
</script>

<template>
  <DataTable :columns="PAY_PERIOD_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
    <template #cell-period="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.periodText }}</span></template>
    <template #cell-cutoff="{ row }">{{ row.cutoffText }}</template>
    <template #cell-pay_date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.payDateText }}</span></template>
    <template #cell-status="{ row }">
      <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
    </template>
    <template #actions="{ row }">
      <div class="flex justify-end">
        <button
          v-if="row.canDelete"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          class="text-danger"
          :disabled="isBusy"
          :aria-label="`Delete period ${row.periodText}`"
          @click="emit('delete', row)"
        >
          <Trash2 :size="16" aria-hidden="true" />
          <span class="hidden sm:inline">Delete</span>
        </button>
      </div>
    </template>
  </DataTable>
</template>
