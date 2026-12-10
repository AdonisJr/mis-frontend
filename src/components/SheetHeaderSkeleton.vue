<script setup>
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'

defineProps({
  fieldCount: { type: Number, required: true },
})
</script>

<template>
  <div class="mb-4 border-b border-line pb-3">
    <span class="mb-3 flex h-7 items-center"><SkeletonBlock width-class="w-64" height-class="h-6" /></span>
    <SkeletonFieldList
      :field-count="fieldCount"
      grid-class="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2"
      inline-label-class="w-28"
    />
  </div>
</template>
