<script setup>
import DataTable from '@/components/DataTable.vue'

const ROW_KEY = 'key'
const AMOUNT_CELL_CLASS = 'block text-right tabular-nums'

defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  emptyText: { type: String, default: '' },
})
</script>

<template>
  <DataTable :columns="columns" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
    <template v-for="column in columns" :key="column.key" #[`cell-${column.key}`]="{ row }">
      <span :class="[{ [AMOUNT_CELL_CLASS]: column.isAmount, 'font-bold': row.isTotal }]">{{ row[column.key] }}</span>
    </template>
  </DataTable>
</template>
