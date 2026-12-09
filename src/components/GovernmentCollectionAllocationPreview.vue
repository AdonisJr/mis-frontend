<script setup>
const GROUP_LABEL = 'Open lines this collection covers'
const EMPTY_TEXT = 'No open lines on this claim.'
const CHECKBOX_CLASS =
  'size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

defineProps({
  rows: { type: Array, required: true },
  selectedTotalText: { type: String, required: true },
  amountText: { type: String, required: true },
  differenceText: { type: String, required: true },
  isDifferent: { type: Boolean, default: false },
  errorText: { type: String, default: '' },
  rowErrors: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['toggle'])
</script>

<template>
  <fieldset class="space-y-2">
    <legend class="mb-1 text-sm font-semibold text-ink">{{ GROUP_LABEL }}</legend>
    <p v-if="rows.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
    <div class="max-h-60 space-y-1 overflow-y-auto">
      <div v-for="row in rows" :key="row.key" class="rounded-md border border-line px-3 py-2">
        <label class="flex items-center gap-3 text-sm text-ink">
          <input type="checkbox" :checked="row.isSelected" :class="CHECKBOX_CLASS" @change="emit('toggle', row.lineId)" />
          <span class="min-w-0 flex-1 font-semibold">{{ row.studentName }}</span>
          <span class="font-semibold tabular-nums">{{ row.amountText }}</span>
        </label>
        <p v-if="rowErrors[row.lineId]" role="alert" class="mt-1 text-xs text-danger">{{ rowErrors[row.lineId] }}</p>
      </div>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-2 text-sm tabular-nums">
      <p class="text-ink">Selected {{ selectedTotalText }} of {{ amountText }}</p>
      <p :class="isDifferent ? 'text-danger' : 'text-ink-muted'">Difference {{ differenceText }}</p>
    </div>
    <p v-if="errorText !== ''" role="alert" class="text-xs text-danger">{{ errorText }}</p>
  </fieldset>
</template>
