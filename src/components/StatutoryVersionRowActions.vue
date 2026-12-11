<script setup>
import { Copy } from '@lucide/vue'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  version: { type: Object, required: true },
})

const emit = defineEmits(['open', 'copy'])
</script>

<template>
  <div class="flex justify-end gap-2">
    <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="emit('open', props.version)">Open</button>
    <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="emit('copy', props.version)">
      <Copy :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Copy as new version</span>
      <span class="sm:hidden">Copy</span>
    </button>
  </div>
</template>
