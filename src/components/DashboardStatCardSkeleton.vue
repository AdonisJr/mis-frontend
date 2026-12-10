<script setup>
import SkeletonBlock from '@/components/SkeletonBlock.vue'

defineProps({
  hasDetail: { type: Boolean, default: true },
})
</script>

<template>
  <div class="rounded-lg border border-line bg-surface p-3">
    <span class="flex h-4 items-center"><SkeletonBlock width-class="w-24" height-class="h-3" /></span>
    <span class="flex h-8 items-center"><SkeletonBlock width-class="w-20" height-class="h-6" /></span>
    <span v-if="hasDetail" class="flex h-4 items-center">
      <SkeletonBlock width-class="w-32" height-class="h-3" />
    </span>
  </div>
</template>
