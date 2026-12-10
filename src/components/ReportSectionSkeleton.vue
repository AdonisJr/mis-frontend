<script setup>
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { REPORT_SECTION_SKELETON_COLUMNS, SKELETON_ALIGN_END } from '@/utils/skeletonLayout.js'

const SECTION_ROW_COUNT = 4
const SECTION_CELL_CLASS = 'px-4 py-2'
const SECTION_HEAD_CELL_CLASS = 'px-4 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const SECTION_ALIGN_BY_KEY = Object.freeze({ amount: SKELETON_ALIGN_END })
</script>

<template>
  <section class="border-t border-line">
    <div class="px-4 pt-3">
      <span class="flex h-5 items-center"><SkeletonBlock width-class="w-40" /></span>
    </div>
    <SkeletonTable
      :columns="REPORT_SECTION_SKELETON_COLUMNS"
      :row-count="SECTION_ROW_COUNT"
      :cell-class="SECTION_CELL_CLASS"
      :head-cell-class="SECTION_HEAD_CELL_CLASS"
      :align-by-key="SECTION_ALIGN_BY_KEY"
    />
  </section>
</template>
