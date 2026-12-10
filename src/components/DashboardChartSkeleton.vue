<script setup>
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const HORIZONTAL_ROW_COUNT = 5
const HORIZONTAL_ORIENTATION = 'horizontal'
const LINE_CLASS = 'flex h-4 items-center'
const horizontalRowKeys = buildSkeletonKeys(HORIZONTAL_ROW_COUNT)

defineProps({
  orientation: { type: String, default: 'vertical' },
})
</script>

<template>
  <div class="space-y-2">
    <span :class="LINE_CLASS"><SkeletonBlock width-class="w-28" height-class="h-3" /></span>
    <ul v-if="orientation === HORIZONTAL_ORIENTATION" class="space-y-1.5">
      <li v-for="rowKey in horizontalRowKeys" :key="rowKey" class="flex items-center gap-2">
        <span class="flex h-4 w-32 shrink-0 items-center">
          <SkeletonBlock width-class="w-3/4" height-class="h-3" />
        </span>
        <SkeletonBlock width-class="flex-1" height-class="h-2" />
        <SkeletonBlock width-class="w-12" height-class="h-3" />
      </li>
    </ul>
    <template v-else>
      <SkeletonBlock width-class="w-full" height-class="h-32" />
      <span :class="LINE_CLASS"><SkeletonBlock width-class="w-full" height-class="h-3" /></span>
    </template>
    <span v-if="orientation === HORIZONTAL_ORIENTATION" :class="LINE_CLASS">
      <SkeletonBlock width-class="w-48" height-class="h-3" />
    </span>
  </div>
</template>
