<script setup>
import { formatRowCell } from '@/utils/statutoryTableDisplay.js'

const EMPTY_TEXT = 'No rows.'

defineProps({
  rows: { type: Array, required: true },
  columns: { type: Array, required: true },
})
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment text-xs uppercase tracking-wider text-ink-muted">
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col" class="px-4 py-2">{{ column.label }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="rows.length === 0">
          <td :colspan="columns.length" class="border-t border-line px-4 py-6 text-center text-ink-muted">{{ EMPTY_TEXT }}</td>
        </tr>
        <tr v-for="(row, rowIndex) in rows" :key="rowIndex" class="border-t border-line hover:bg-accent-soft">
          <td v-for="column in columns" :key="column.key" class="px-4 py-2 text-right tabular-nums text-ink">
            {{ formatRowCell(row, column) }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
