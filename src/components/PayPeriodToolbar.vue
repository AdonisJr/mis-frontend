<script setup>
const YEAR_LABEL = 'Year'
const GENERATE_LABEL = 'Generate periods'
const INACTIVE_HINT = 'Reactivate the schedule to generate periods.'
const YEAR_SELECT_ID = 'pay-period-year'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  year: { type: String, required: true },
  yearOptions: { type: Array, required: true },
  canGenerate: { type: Boolean, default: true },
  isBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['update:year', 'generate'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
    <div class="sm:w-40">
      <label :for="YEAR_SELECT_ID" class="mb-1 block text-sm font-semibold text-ink">{{ YEAR_LABEL }}</label>
      <select :id="YEAR_SELECT_ID" :value="year" :class="INPUT_CLASS" @change="emit('update:year', $event.target.value)">
        <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
      </select>
    </div>
    <div class="flex flex-col gap-1">
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="!canGenerate || isBusy" @click="emit('generate')">
        {{ GENERATE_LABEL }}
      </button>
      <p v-if="!canGenerate" class="text-xs text-ink-muted">{{ INACTIVE_HINT }}</p>
    </div>
  </div>
</template>
