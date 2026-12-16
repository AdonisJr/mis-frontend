<script setup>
import SkeletonTableRows from '@/components/SkeletonTableRows.vue'

const AMOUNT_CELL_CLASS = 'whitespace-nowrap px-2 py-1.5 text-right tabular-nums'
const TEXT_CELL_CLASS = 'px-2 py-1.5'
const HEADER_CLASS = 'px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'

defineProps({
  columns: { type: Array, required: true },
  rows: { type: Array, default: () => [] },
  totalRow: { type: Object, default: null },
  emptyText: { type: String, default: '' },
  isLoading: { type: Boolean, default: false },
})
</script>

<template>
  <div class="overflow-x-auto print:overflow-visible">
    <table class="w-full text-left text-xs" :aria-busy="isLoading">
      <thead class="bg-parchment">
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col" :class="[HEADER_CLASS, column.isAmount ? 'text-right' : '']">
            {{ column.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <SkeletonTableRows v-if="isLoading && rows.length === 0" :columns="columns" cell-class="px-2 py-1.5" has-loading-label />
        <tr v-else-if="rows.length === 0">
          <td :colspan="columns.length" class="border-t border-line px-2 py-6 text-center text-ink-muted">{{ emptyText }}</td>
        </tr>
        <tr v-for="row in rows" :key="row.key" class="border-t border-line">
          <td v-for="column in columns" :key="column.key" :class="column.isAmount ? AMOUNT_CELL_CLASS : TEXT_CELL_CLASS">
            {{ row.cells[column.key] }}
          </td>
        </tr>
        <tr v-if="totalRow" class="border-t-2 border-line font-bold">
          <td v-for="column in columns" :key="column.key" :class="column.isAmount ? AMOUNT_CELL_CLASS : TEXT_CELL_CLASS">
            {{ totalRow.cells[column.key] }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
