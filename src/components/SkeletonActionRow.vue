<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const props = defineProps({
  actionCount: { type: Number, default: 1 },
})

const actionKeys = computed(() => buildSkeletonKeys(props.actionCount))
</script>

<template>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <span class="flex h-5 items-center">
      <SkeletonBlock width-class="w-32" />
    </span>
    <div class="flex flex-wrap gap-2">
      <SkeletonBlock v-for="actionKey in actionKeys" :key="actionKey" width-class="w-24" height-class="h-8" />
    </div>
  </div>
</template>
