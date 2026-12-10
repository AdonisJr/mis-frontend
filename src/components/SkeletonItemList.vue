<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import {
  buildSkeletonKeys,
  clampSkeletonRowCount,
  pickSkeletonBarWidthClass,
} from '@/utils/skeletonLayout.js'

const CHECKBOX_CLASS = 'flex h-5 shrink-0 items-center'
const TITLE_CLASS = 'flex h-5 items-center'
const SUB_LINE_CLASS = 'flex h-4 items-center'
const TRAILING_WIDTH_CLASS = 'w-24 shrink-0'

const props = defineProps({
  itemCount: { type: Number, required: true },
  listClass: { type: String, default: '' },
  itemClass: { type: String, required: true },
  hasCheckbox: { type: Boolean, default: false },
  hasSubLine: { type: Boolean, default: false },
  hasTrailing: { type: Boolean, default: false },
})

const itemKeys = computed(() => buildSkeletonKeys(clampSkeletonRowCount(props.itemCount)))
</script>

<template>
  <div :class="listClass">
    <div v-for="(itemKey, index) in itemKeys" :key="itemKey" :class="itemClass">
      <span v-if="hasCheckbox" :class="CHECKBOX_CLASS">
        <SkeletonBlock width-class="w-4" height-class="h-4" />
      </span>
      <div class="min-w-0 flex-1">
        <span :class="TITLE_CLASS">
          <SkeletonBlock :width-class="pickSkeletonBarWidthClass(index, 0)" />
        </span>
        <span v-if="hasSubLine" :class="SUB_LINE_CLASS">
          <SkeletonBlock width-class="w-1/3" height-class="h-3" />
        </span>
      </div>
      <SkeletonBlock v-if="hasTrailing" :width-class="TRAILING_WIDTH_CLASS" height-class="h-8" />
    </div>
  </div>
</template>
