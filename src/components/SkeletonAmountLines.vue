<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const LINE_BASE_CLASS = 'flex h-5 items-center justify-between gap-3'

const props = defineProps({
  lineCount: { type: Number, required: true },
  listClass: { type: String, default: 'space-y-1' },
  lineClass: { type: String, default: '' },
  blockColorClass: { type: String, default: 'bg-parchment' },
})

const lineKeys = computed(() => buildSkeletonKeys(props.lineCount))
</script>

<template>
  <div :class="listClass">
    <div v-for="lineKey in lineKeys" :key="lineKey" :class="[LINE_BASE_CLASS, lineClass]">
      <SkeletonBlock width-class="w-32" :color-class="blockColorClass" />
      <SkeletonBlock width-class="w-20" :color-class="blockColorClass" />
    </div>
  </div>
</template>
