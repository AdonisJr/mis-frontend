<script setup>
import { TriangleAlert } from '@lucide/vue'

const CHIP_LABEL = 'Day closed'

defineProps({
  text: { type: String, required: true },
})
</script>

<template>
  <section role="status" class="rounded-lg border border-line bg-surface px-4 py-3">
    <div class="flex flex-wrap items-center gap-2">
      <TriangleAlert :size="16" class="text-warning" aria-hidden="true" />
      <span class="rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning">{{ CHIP_LABEL }}</span>
      <p class="text-sm text-ink">{{ text }}</p>
    </div>
  </section>
</template>
