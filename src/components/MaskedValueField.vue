<script setup>
import { Eye, EyeOff } from '@lucide/vue'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  label: { type: String, required: true },
  displayValue: { type: String, required: true },
  isRevealed: { type: Boolean, default: false },
  isBusy: { type: Boolean, default: false },
  canReveal: { type: Boolean, default: true },
})

const emit = defineEmits(['reveal', 'hide'])
</script>

<template>
  <div class="flex items-center justify-between gap-3">
    <div class="min-w-0">
      <p class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ label }}</p>
      <p class="mt-0.5 truncate font-mono text-sm text-ink">{{ displayValue }}</p>
    </div>
    <button
      v-if="canReveal && !isRevealed"
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`Reveal ${label}`"
      :disabled="isBusy"
      @click="emit('reveal')"
    >
      <Eye :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Reveal</span>
    </button>
    <button
      v-if="isRevealed"
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`Hide ${label}`"
      :disabled="isBusy"
      @click="emit('hide')"
    >
      <EyeOff :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Hide</span>
    </button>
  </div>
</template>
