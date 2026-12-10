<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { buildSkeletonKeys, pickSkeletonBarWidthClass } from '@/utils/skeletonLayout.js'

const INLINE_ITEM_CLASS = 'flex gap-2'
const INLINE_LABEL_BASE_CLASS = 'flex h-5 shrink-0 items-center'
const INLINE_VALUE_CLASS = 'flex h-5 min-w-0 flex-1 items-center'
const STACKED_LABEL_CLASS = 'flex h-4 items-center'
const STACKED_VALUE_CLASS = 'flex h-5 items-center'

const props = defineProps({
  fieldCount: { type: Number, required: true },
  gridClass: { type: String, required: true },
  itemClass: { type: String, default: '' },
  inlineLabelClass: { type: String, default: '' },
  blockColorClass: { type: String, default: 'bg-parchment' },
})

const fieldKeys = computed(() => buildSkeletonKeys(props.fieldCount))
const isInline = computed(() => props.inlineLabelClass !== '')
const itemClasses = computed(() => [props.itemClass, isInline.value ? INLINE_ITEM_CLASS : ''])
</script>

<template>
  <div :class="gridClass">
    <div v-for="(fieldKey, index) in fieldKeys" :key="fieldKey" :class="itemClasses">
      <template v-if="isInline">
        <span :class="[INLINE_LABEL_BASE_CLASS, inlineLabelClass]">
          <SkeletonBlock width-class="w-3/4" height-class="h-3" :color-class="blockColorClass" />
        </span>
        <span :class="INLINE_VALUE_CLASS">
          <SkeletonBlock :width-class="pickSkeletonBarWidthClass(index, 1)" :color-class="blockColorClass" />
        </span>
      </template>
      <template v-else>
        <span :class="STACKED_LABEL_CLASS">
          <SkeletonBlock width-class="w-20" height-class="h-3" :color-class="blockColorClass" />
        </span>
        <span :class="STACKED_VALUE_CLASS">
          <SkeletonBlock :width-class="pickSkeletonBarWidthClass(index, 0)" :color-class="blockColorClass" />
        </span>
      </template>
    </div>
  </div>
</template>
