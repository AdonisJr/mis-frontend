<script setup>
import DataTable from '@/components/DataTable.vue'
import { UNDEPOSITED_COLUMNS } from '@/utils/bankDepositDisplay.js'

const PANEL_TITLE = 'Undeposited collections'
const TOTAL_LABEL = 'Total waiting'
const EMPTY_TEXT = 'Nothing waiting for deposit.'
const ROW_KEY = 'key'

defineProps({
  rows: { type: Array, required: true },
  totalText: { type: String, required: true },
  isLoading: { type: Boolean, default: false },
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-baseline justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <p class="text-sm text-ink-muted">
        {{ TOTAL_LABEL }}
        <span class="ml-1 text-lg font-bold tabular-nums text-ink">{{ totalText }}</span>
      </p>
    </div>
    <DataTable :columns="UNDEPOSITED_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-business_date="{ row }">
        <span class="tabular-nums">{{ row.businessDateText }}</span>
      </template>
      <template #cell-cashier="{ row }">{{ row.cashierName }}</template>
      <template #cell-counted_total="{ row }">
        <span class="block text-right tabular-nums">{{ row.countedText }}</span>
      </template>
      <template #cell-deposited_total="{ row }">
        <span class="block text-right tabular-nums">{{ row.depositedText }}</span>
      </template>
      <template #cell-remaining_amount="{ row }">
        <span class="block text-right font-semibold tabular-nums">{{ row.remainingText }}</span>
      </template>
    </DataTable>
  </section>
</template>
