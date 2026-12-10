<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const LABEL_CLASS = 'mb-1 flex h-5 items-center'
const CAPTION_CLASS = 'mb-1 flex h-4 items-center'

const props = defineProps({
  fieldCount: { type: Number, required: true },
  gridClass: { type: String, default: 'space-y-4' },
  inputHeightClass: { type: String, default: 'h-9.5' },
  hasCaption: { type: Boolean, default: false },
})

const fieldKeys = computed(() => buildSkeletonKeys(props.fieldCount))
</script>

<template>
  <div :class="gridClass">
    <div v-for="fieldKey in fieldKeys" :key="fieldKey">
      <span :class="LABEL_CLASS">
        <SkeletonBlock width-class="w-24" height-class="h-3.5" />
      </span>
      <span v-if="hasCaption" :class="CAPTION_CLASS">
        <SkeletonBlock width-class="w-32" height-class="h-3" />
      </span>
      <SkeletonBlock width-class="w-full" :height-class="inputHeightClass" />
    </div>
  </div>
</template>
