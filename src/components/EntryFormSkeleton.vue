<script setup>
import SkeletonAmountLines from '@/components/SkeletonAmountLines.vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const LINE_ROW_COUNT = 3
const AMOUNT_LINE_COUNT = 3
const lineRowKeys = buildSkeletonKeys(LINE_ROW_COUNT)
const AMOUNT_BOX_CLASS = 'space-y-1 rounded-md border border-line bg-page px-3 py-2'
const AMOUNT_BLOCK_COLOR_CLASS = 'bg-line'

defineProps({
  buttonCount: { type: Number, required: true },
  lineCellWidthClasses: { type: Array, required: true },
})
</script>

<template>
  <SkeletonRegion class="space-y-4">
    <span class="flex h-5 items-center"><SkeletonBlock width-class="w-32" /></span>
    <div class="space-y-4 rounded-lg border border-line bg-surface p-4">
      <slot />
      <div>
        <span class="mb-1 flex h-5 items-center"><SkeletonBlock width-class="w-24" /></span>
        <div class="space-y-3">
          <div v-for="rowKey in lineRowKeys" :key="rowKey" class="flex items-start gap-2">
            <SkeletonBlock
              v-for="(widthClass, cellIndex) in lineCellWidthClasses"
              :key="cellIndex"
              :width-class="widthClass"
              height-class="h-9.5"
            />
          </div>
        </div>
      </div>
      <SkeletonAmountLines
        :line-count="AMOUNT_LINE_COUNT"
        :list-class="AMOUNT_BOX_CLASS"
        :block-color-class="AMOUNT_BLOCK_COLOR_CLASS"
      />
      <div class="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
        <SkeletonBlock v-for="buttonKey in buttonCount" :key="buttonKey" width-class="w-24" height-class="h-8" />
      </div>
    </div>
  </SkeletonRegion>
</template>
