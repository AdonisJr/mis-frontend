<script setup>
import { REMITTANCE_MONTH_OPTIONS } from '@/utils/remittanceDueDisplay.js'

const MONTH_ID = 'remittance-due-month'
const YEAR_ID = 'remittance-due-year'
const YEAR_ERROR_ID = 'remittance-due-year-error'
const YEAR_MAX_LENGTH = 4
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  month: { type: String, required: true },
  year: { type: String, required: true },
  yearError: { type: String, default: '' },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:month', 'update:year'])
</script>

<template>
  <div class="border-b border-line px-4 py-3 print:hidden">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
      <div class="sm:w-48">
        <label :for="MONTH_ID" :class="LABEL_CLASS">Month</label>
        <select :id="MONTH_ID" :value="month" :class="INPUT_CLASS" :disabled="isDisabled" @change="emit('update:month', $event.target.value)">
          <option v-for="monthOption in REMITTANCE_MONTH_OPTIONS" :key="monthOption.value" :value="monthOption.value">
            {{ monthOption.label }}
          </option>
        </select>
      </div>
      <div class="sm:w-32">
        <label :for="YEAR_ID" :class="LABEL_CLASS">Year</label>
        <input
          :id="YEAR_ID"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          :maxlength="YEAR_MAX_LENGTH"
          :value="year"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(yearError)"
          :aria-describedby="yearError ? YEAR_ERROR_ID : undefined"
          @input="emit('update:year', $event.target.value)"
        />
        <p v-if="yearError" :id="YEAR_ERROR_ID" class="mt-1 text-xs text-danger">{{ yearError }}</p>
      </div>
      <slot />
    </div>
  </div>
</template>
