<script setup>
import { PAYROLL_RUN_PURPOSE_OPTIONS, PAYROLL_RUN_STATUS_OPTIONS, PAYROLL_RUN_TYPE_OPTIONS } from '@/utils/payrollRunDisplay.js'

const ID_PREFIX = 'payroll-run-filter'
const STATUS_LABEL = 'Status'
const ALL_STATUSES_LABEL = 'All statuses'
const TYPE_LABEL = 'Type'
const ALL_TYPES_LABEL = 'All types'
const PURPOSE_LABEL = 'Purpose'
const ALL_PURPOSES_LABEL = 'All purposes'
const DATE_FROM_LABEL = 'Pay date from'
const DATE_TO_LABEL = 'Pay date to'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  status: { type: String, required: true },
  type: { type: String, required: true },
  purpose: { type: String, default: '' },
  dateFrom: { type: String, required: true },
  dateTo: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:filter'])

function emitFilter(filterKey, filterValue) {
  emit('update:filter', { key: filterKey, value: filterValue })
}
</script>

<template>
  <div class="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-2 lg:grid-cols-5">
    <div>
      <label :for="`${ID_PREFIX}-status`" class="mb-1 block text-sm font-semibold text-ink">{{ STATUS_LABEL }}</label>
      <select
        :id="`${ID_PREFIX}-status`"
        :value="status"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('status', $event.target.value)"
      >
        <option value="">{{ ALL_STATUSES_LABEL }}</option>
        <option v-for="option in PAYROLL_RUN_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${ID_PREFIX}-type`" class="mb-1 block text-sm font-semibold text-ink">{{ TYPE_LABEL }}</label>
      <select
        :id="`${ID_PREFIX}-type`"
        :value="type"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('type', $event.target.value)"
      >
        <option value="">{{ ALL_TYPES_LABEL }}</option>
        <option v-for="option in PAYROLL_RUN_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${ID_PREFIX}-purpose`" class="mb-1 block text-sm font-semibold text-ink">{{ PURPOSE_LABEL }}</label>
      <select
        :id="`${ID_PREFIX}-purpose`"
        :value="purpose"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('purpose', $event.target.value)"
      >
        <option value="">{{ ALL_PURPOSES_LABEL }}</option>
        <option v-for="option in PAYROLL_RUN_PURPOSE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${ID_PREFIX}-date-from`" class="mb-1 block text-sm font-semibold text-ink">{{ DATE_FROM_LABEL }}</label>
      <input
        :id="`${ID_PREFIX}-date-from`"
        type="date"
        :value="dateFrom"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        @input="emitFilter('dateFrom', $event.target.value)"
      />
    </div>
    <div>
      <label :for="`${ID_PREFIX}-date-to`" class="mb-1 block text-sm font-semibold text-ink">{{ DATE_TO_LABEL }}</label>
      <input
        :id="`${ID_PREFIX}-date-to`"
        type="date"
        :value="dateTo"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        @input="emitFilter('dateTo', $event.target.value)"
      />
    </div>
  </div>
</template>
