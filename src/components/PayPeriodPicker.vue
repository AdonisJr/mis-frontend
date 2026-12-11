<script setup>
const SCHEDULE_LABEL = 'Pay schedule'
const YEAR_LABEL = 'Year'
const PERIOD_LABEL = 'Period'
const EMPTY_PERIODS_TEXT = 'No periods for this year. Generate them under Payroll > Pay schedules.'
const FIELD_ID_PREFIX = 'pay-period-picker-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  scheduleId: { type: String, required: true },
  year: { type: String, required: true },
  periodId: { type: String, required: true },
  scheduleOptions: { type: Array, default: () => [] },
  yearOptions: { type: Array, default: () => [] },
  periodOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:scheduleId', 'update:year', 'update:periodId'])
</script>

<template>
  <div class="px-4 py-3">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div class="sm:w-56">
        <label :for="`${FIELD_ID_PREFIX}schedule`" class="mb-1 block text-sm font-semibold text-ink">{{ SCHEDULE_LABEL }}</label>
        <select
          :id="`${FIELD_ID_PREFIX}schedule`"
          :value="scheduleId"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          @change="emit('update:scheduleId', $event.target.value)"
        >
          <option v-for="option in scheduleOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <div class="sm:w-32">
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
      <div class="sm:flex-1">
        <label :for="`${FIELD_ID_PREFIX}period`" class="mb-1 block text-sm font-semibold text-ink">{{ PERIOD_LABEL }}</label>
        <select
          :id="`${FIELD_ID_PREFIX}period`"
          :value="periodId"
          :class="INPUT_CLASS"
          :disabled="isDisabled || periodOptions.length === 0"
          @change="emit('update:periodId', $event.target.value)"
        >
          <option v-for="option in periodOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
    </div>
    <p v-if="periodOptions.length === 0 && !isDisabled" class="mt-2 text-xs text-ink-muted">{{ EMPTY_PERIODS_TEXT }}</p>
  </div>
</template>
