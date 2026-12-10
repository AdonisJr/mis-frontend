<script setup>
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { ACCOUNTING_YEAR_MAX, ACCOUNTING_YEAR_MIN } from '@/utils/accountingPeriodDisplay.js'

const YEAR_ID = 'accounting-year'
const YEAR_ERROR_ID = 'accounting-year-error'
const YEAR_LABEL = 'Year'
const PREVIOUS_LABEL = 'Previous year'
const NEXT_LABEL = 'Next year'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-28 rounded-md border border-line bg-surface px-3 py-2 text-sm tabular-nums text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const STEP_BUTTON_CLASS =
  'inline-flex items-center rounded-md border border-line bg-surface p-2 text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  yearText: { type: String, required: true },
  yearError: { type: String, default: '' },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:yearText', 'previous', 'next'])
</script>

<template>
  <div>
    <label :for="YEAR_ID" :class="LABEL_CLASS">{{ YEAR_LABEL }}</label>
    <div class="flex items-center gap-2">
      <button type="button" :class="STEP_BUTTON_CLASS" :aria-label="PREVIOUS_LABEL" :disabled="isDisabled" @click="emit('previous')">
        <ChevronLeft :size="16" aria-hidden="true" />
      </button>
      <input
        :id="YEAR_ID"
        type="number"
        inputmode="numeric"
        :min="ACCOUNTING_YEAR_MIN"
        :max="ACCOUNTING_YEAR_MAX"
        :value="yearText"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="yearError !== ''"
        :aria-describedby="yearError !== '' ? YEAR_ERROR_ID : undefined"
        @input="emit('update:yearText', $event.target.value)"
      />
      <button type="button" :class="STEP_BUTTON_CLASS" :aria-label="NEXT_LABEL" :disabled="isDisabled" @click="emit('next')">
        <ChevronRight :size="16" aria-hidden="true" />
      </button>
    </div>
    <p v-if="yearError !== ''" :id="YEAR_ERROR_ID" role="alert" class="mt-1 text-xs text-danger">{{ yearError }}</p>
  </div>
</template>
