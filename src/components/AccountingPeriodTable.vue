<script setup>
import DataTable from '@/components/DataTable.vue'
import { PERIOD_COLUMNS } from '@/utils/accountingPeriodDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No months to show.'
const CLOSE_LABEL = 'Close'
const REOPEN_LABEL = 'Reopen'
const CHIP_CLASS = 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, default: () => [] },
  isBusy: { type: Boolean, default: false },
  isLoading: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'reopen'])
</script>

<template>
  <DataTable :columns="PERIOD_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
    <template #cell-status="{ row }">
      <span v-if="row.statusChip" :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      <p v-if="row.reopenNote" class="mt-1 text-xs text-ink-muted">{{ row.reopenNote }}</p>
    </template>
    <template #cell-entry_count="{ row }">
      <span class="tabular-nums">{{ row.entryCountText }}</span>
    </template>
    <template #cell-closed_by="{ row }">{{ row.closedByText }}</template>
    <template #cell-closed_at="{ row }">{{ row.closedAtText }}</template>
    <template #actions="{ row }">
      <button v-if="row.canClose" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('close', row)">
        {{ CLOSE_LABEL }}
      </button>
      <button v-if="row.canReopen" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('reopen', row)">
        {{ REOPEN_LABEL }}
      </button>
    </template>
  </DataTable>
</template>
