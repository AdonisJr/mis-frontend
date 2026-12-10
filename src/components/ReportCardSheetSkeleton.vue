<script setup>
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { REPORT_CARD_SKELETON_COLUMNS, SKELETON_ALIGN_CENTER } from '@/utils/skeletonLayout.js'

const INFO_FIELD_COUNT = 6
const GRADES_CELL_CLASS = 'px-3 py-1.5'
const GRADES_HEAD_CELL_CLASS = 'px-3 py-2 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const GRADES_ALIGN_BY_KEY = Object.freeze({
  q1: SKELETON_ALIGN_CENTER,
  q2: SKELETON_ALIGN_CENTER,
  q3: SKELETON_ALIGN_CENTER,
  q4: SKELETON_ALIGN_CENTER,
  final: SKELETON_ALIGN_CENTER,
})
</script>

<template>
  <div class="text-ink">
    <div class="mb-4 border-b border-line pb-3">
      <span class="flex h-5 items-center justify-center"><SkeletonBlock width-class="w-40" /></span>
      <span class="flex h-7 items-center justify-center"><SkeletonBlock width-class="w-48" height-class="h-6" /></span>
    </div>
    <SkeletonFieldList
      :field-count="INFO_FIELD_COUNT"
      grid-class="mb-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm"
      inline-label-class="w-24"
    />
    <div class="mb-4">
      <span class="mb-1 flex h-5 items-center"><SkeletonBlock width-class="w-32" /></span>
      <SkeletonTable
        :columns="REPORT_CARD_SKELETON_COLUMNS"
        :cell-class="GRADES_CELL_CLASS"
        :head-cell-class="GRADES_HEAD_CELL_CLASS"
        :align-by-key="GRADES_ALIGN_BY_KEY"
      />
    </div>
  </div>
</template>
