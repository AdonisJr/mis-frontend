<script setup>
import { computed } from 'vue'
import DataTable from '@/components/DataTable.vue'
import { PREVIEW_COLUMNS, buildPreviewNotes, buildPreviewRows } from '@/utils/statutoryTableDisplay.js'

const ROW_KEY = 'key'
const TOTAL_ROW_KEY = 'total'

const props = defineProps({
  preview: { type: Object, default: null },
})

const previewRows = computed(() => buildPreviewRows(props.preview))
const previewNotes = computed(() => buildPreviewNotes(props.preview))

function getCellClass(row) {
  return row.key === TOTAL_ROW_KEY ? 'font-bold' : ''
}
</script>

<template>
  <div v-if="preview" class="space-y-3">
    <DataTable :columns="PREVIEW_COLUMNS" :rows="previewRows" :row-key="ROW_KEY">
      <template #cell-label="{ row, value }"><span :class="getCellClass(row)">{{ value }}</span></template>
      <template #cell-employee="{ row, value }"><span class="tabular-nums" :class="getCellClass(row)">{{ value }}</span></template>
      <template #cell-employer="{ row, value }"><span class="tabular-nums" :class="getCellClass(row)">{{ value }}</span></template>
    </DataTable>
    <ul class="space-y-1 text-xs text-ink-muted">
      <li v-for="note in previewNotes" :key="note">{{ note }}</li>
    </ul>
  </div>
</template>
