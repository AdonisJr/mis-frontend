<script setup>
import RatingBandChip from '@/components/RatingBandChip.vue'

const PREVIEW_CAPTION = 'Preview'

defineProps({
  overallScore: { type: String, default: null },
  ratingLabel: { type: String, default: null },
  isPreview: { type: Boolean, default: false },
  hintText: { type: String, default: '' },
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-3 rounded-md border border-line bg-parchment px-4 py-3">
    <p class="font-display text-2xl font-semibold tabular-nums text-ink">{{ overallScore ?? '—' }}</p>
    <RatingBandChip v-if="overallScore" :overall-score="overallScore" :rating-label="ratingLabel" />
    <p v-if="isPreview && overallScore" class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ PREVIEW_CAPTION }}</p>
    <p v-if="hintText" class="basis-full text-xs text-ink-muted">{{ hintText }}</p>
  </div>
</template>
