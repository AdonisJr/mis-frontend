<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import {
  SKELETON_LOADING_LABEL,
  SKELETON_MAX_ROW_COUNT,
  buildSkeletonColumns,
  buildSkeletonTableRows,
} from '@/utils/skeletonLayout.js'

const DATA_CELL_CLASS = 'flex h-5 items-center'
const ACTIONS_CELL_CLASS = 'flex h-8 items-center justify-end gap-2'
const ACTION_BLOCK_WIDTH_CLASS = 'w-20'
const ACTION_BLOCK_HEIGHT_CLASS = 'h-8'

const props = defineProps({
  columns: { type: Array, required: true },
  hasActions: { type: Boolean, default: false },
  rowCount: { type: Number, default: SKELETON_MAX_ROW_COUNT },
  cellClass: { type: String, default: 'px-4 py-3' },
  alignByKey: { type: Object, default: () => ({}) },
  hasLoadingLabel: { type: Boolean, default: false },
})

const rows = computed(() =>
  buildSkeletonTableRows(buildSkeletonColumns(props.columns, props.alignByKey), props.rowCount),
)
const firstRowKey = computed(() => rows.value[0]?.key)
</script>

<template>
  <tr v-for="row in rows" :key="row.key" class="border-t border-line">
    <td v-for="(cell, cellIndex) in row.cells" :key="cell.key" :class="cellClass">
      <span :class="[DATA_CELL_CLASS, cell.alignClass]">
        <span v-if="hasLoadingLabel && row.key === firstRowKey && cellIndex === 0" class="sr-only">
          {{ SKELETON_LOADING_LABEL }}
        </span>
        <SkeletonBlock :width-class="cell.widthClass" />
      </span>
    </td>
    <td v-if="hasActions" :class="[cellClass, 'text-right']">
      <span :class="ACTIONS_CELL_CLASS">
        <SkeletonBlock :width-class="ACTION_BLOCK_WIDTH_CLASS" :height-class="ACTION_BLOCK_HEIGHT_CLASS" />
      </span>
    </td>
  </tr>
</template>
