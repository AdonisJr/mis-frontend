<script setup>
import { HOLIDAY_TYPE_OPTIONS } from '@/utils/holidayDisplay.js'

const YEAR_LABEL = 'Year'
const TYPE_LABEL = 'Type'
const ALL_TYPES_LABEL = 'All types'
const FIELD_ID_PREFIX = 'holiday-filter-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  year: { type: String, required: true },
  type: { type: String, required: true },
  yearOptions: { type: Array, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:year', 'update:type'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
    <div class="sm:w-40">
      <label :for="`${FIELD_ID_PREFIX}year`" class="mb-1 block text-sm font-semibold text-ink">{{ YEAR_LABEL }}</label>
      <select
        :id="`${FIELD_ID_PREFIX}year`"
        :value="year"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:year', $event.target.value)"
      >
        <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
      </select>
    </div>
    <div class="sm:w-56">
      <label :for="`${FIELD_ID_PREFIX}type`" class="mb-1 block text-sm font-semibold text-ink">{{ TYPE_LABEL }}</label>
      <select
        :id="`${FIELD_ID_PREFIX}type`"
        :value="type"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:type', $event.target.value)"
      >
        <option value="">{{ ALL_TYPES_LABEL }}</option>
        <option v-for="option in HOLIDAY_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
  </div>
</template>
