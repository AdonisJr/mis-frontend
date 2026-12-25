<script setup>
import { Pencil, Trash2 } from '@lucide/vue'
import { COVERED_DELETE_CAPTION, formatDependentName } from '@/utils/dependentDisplay.js'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  dependent: { type: Object, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'delete'])
</script>

<template>
  <div v-if="!isReadOnly" class="flex flex-col items-end gap-1">
    <div class="flex justify-end gap-2">
      <button
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        class="text-ink"
        :aria-label="`Edit ${formatDependentName(dependent)}`"
        @click="emit('edit')"
      >
        <Pencil :size="16" aria-hidden="true" />
        <span class="hidden sm:inline">Edit</span>
      </button>
      <button
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        class="text-danger"
        :aria-label="`Delete ${formatDependentName(dependent)}`"
        :disabled="dependent.is_covered"
        @click="emit('delete')"
      >
        <Trash2 :size="16" aria-hidden="true" />
        <span class="hidden sm:inline">Delete</span>
      </button>
    </div>
    <p v-if="dependent.is_covered" class="text-xs text-ink-muted">{{ COVERED_DELETE_CAPTION }}</p>
  </div>
</template>
