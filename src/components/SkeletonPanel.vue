<script setup>
import { computed } from 'vue'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const props = defineProps({
  hasChip: { type: Boolean, default: false },
  actionCount: { type: Number, default: 0 },
})

const actionKeys = computed(() => buildSkeletonKeys(props.actionCount))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <div class="flex h-5 items-center gap-2">
        <SkeletonBlock width-class="w-32" />
        <SkeletonBlock v-if="hasChip" width-class="w-16" height-class="h-5" radius-class="rounded-full" />
      </div>
      <div v-if="actionKeys.length > 0" class="flex flex-wrap gap-2">
        <SkeletonBlock v-for="actionKey in actionKeys" :key="actionKey" width-class="w-24" height-class="h-8" />
      </div>
    </div>
    <slot />
  </section>
</template>
