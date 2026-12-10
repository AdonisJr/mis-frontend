<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonTableRows from '@/components/SkeletonTableRows.vue'
import {
  SKELETON_MAX_ROW_COUNT,
  buildSkeletonColumns,
} from '@/utils/skeletonLayout.js'

const HEAD_TEXT_ALIGN_CLASSES = Object.freeze({
  'justify-end': 'text-right',
  'justify-center': 'text-center',
})
const HEAD_BAR_CLASS = 'flex h-4 items-center'
const HEAD_ACTIONS_BAR_CLASS = 'flex h-4 items-center justify-end'
const HEAD_BLOCK_COLOR_CLASS = 'bg-line'

const props = defineProps({
  columns: { type: Array, required: true },
  hasActions: { type: Boolean, default: false },
  rowCount: { type: Number, default: SKELETON_MAX_ROW_COUNT },
  cellClass: { type: String, default: 'px-4 py-3' },
  alignByKey: { type: Object, default: () => ({}) },
  headCellClass: {
    type: String,
    default: 'px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted',
  },
})

const headColumns = computed(() =>
  buildSkeletonColumns(props.columns, props.alignByKey).map((column) => ({
    ...column,
    textAlignClass: HEAD_TEXT_ALIGN_CLASSES[column.alignClass] ?? '',
    isBlank: column.label === '',
  })),
)
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment">
        <tr>
          <th
            v-for="column in headColumns"
            :key="column.key"
            scope="col"
            :class="[headCellClass, column.textAlignClass]"
          >
            <span v-if="column.isBlank" :class="[HEAD_BAR_CLASS, column.alignClass]">
              <SkeletonBlock width-class="w-12" height-class="h-3" :color-class="HEAD_BLOCK_COLOR_CLASS" />
            </span>
            <template v-else>{{ column.label }}</template>
          </th>
          <th v-if="hasActions" scope="col" :class="[headCellClass, 'text-right']">
            <span :class="HEAD_ACTIONS_BAR_CLASS">
              <SkeletonBlock width-class="w-12" height-class="h-3" :color-class="HEAD_BLOCK_COLOR_CLASS" />
            </span>
          </th>
        </tr>
      </thead>
      <tbody>
        <SkeletonTableRows
          :columns="columns"
          :has-actions="hasActions"
          :row-count="rowCount"
          :cell-class="cellClass"
          :align-by-key="alignByKey"
        />
      </tbody>
    </table>
  </div>
</template>
