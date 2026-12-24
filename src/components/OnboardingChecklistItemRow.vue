<script setup>
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  itemRow: { type: Object, required: true },
  isBusy: { type: Boolean, default: false },
  isReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle'])
</script>

<template>
  <li class="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
    <div class="min-w-0">
      <p class="text-sm font-semibold text-ink">{{ itemRow.labelText }}</p>
      <p class="text-xs text-ink-muted">{{ itemRow.kindText }} · {{ itemRow.doneText }}</p>
    </div>
    <div class="flex items-center gap-3">
      <span :class="[CHIP_CLASS, itemRow.chip.colorClass]">{{ itemRow.chip.label }}</span>
      <button v-if="!isReadOnly" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('toggle')">
        {{ itemRow.isDone ? 'Mark pending' : 'Mark done' }}
      </button>
    </div>
  </li>
</template>
