<script setup>
import DataTable from '@/components/DataTable.vue'
import { REMITTANCE_DUE_COLUMNS } from '@/utils/remittanceDueDisplay.js'

const ROW_KEY = 'key'
const AMOUNT_CELL_CLASS = 'block text-right tabular-nums'
const AMOUNT_KEYS = Object.freeze([
  { columnKey: 'owed', rowKey: 'owedText' },
  { columnKey: 'paid', rowKey: 'paidText' },
  { columnKey: 'due', rowKey: 'dueText' },
])

defineProps({
  rows: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  emptyText: { type: String, default: '' },
})
</script>

<template>
  <DataTable :columns="REMITTANCE_DUE_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
    <template #cell-agency="{ row }">
      <span :class="{ 'font-bold': row.isTotal }">{{ row.agencyText }}</span>
    </template>
    <template v-for="amountKey in AMOUNT_KEYS" :key="amountKey.columnKey" #[`cell-${amountKey.columnKey}`]="{ row }">
      <span :class="[AMOUNT_CELL_CLASS, { 'font-bold': row.isTotal }]">{{ row[amountKey.rowKey] }}</span>
    </template>
  </DataTable>
</template>
