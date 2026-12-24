<script setup>
const CHIP_CLASS = 'rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-bold tabular-nums text-neutral'
const EMPTY_TEXT = 'No applicants'

defineProps({
  label: { type: String, required: true },
  count: { type: Number, required: true },
})
</script>

<template>
  <section class="w-64 shrink-0 rounded-lg border border-line bg-surface" :aria-label="label">
    <div class="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
      <h3 class="text-sm font-bold text-ink">{{ label }}</h3>
      <span :class="CHIP_CLASS">{{ count }}</span>
    </div>
    <div class="max-h-screen space-y-2 overflow-y-auto p-2">
      <p v-if="count === 0" class="px-1 py-3 text-center text-xs text-ink-muted">{{ EMPTY_TEXT }}</p>
      <slot />
    </div>
  </section>
</template>
