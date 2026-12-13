<script setup>
import { LEAVE_REQUEST_STATUS_OPTIONS } from '@/utils/leaveDisplay.js'

const STATUS_LABEL = 'Status'
const ALL_STATUSES_LABEL = 'All statuses'
const EMPLOYEE_LABEL = 'Employee'
const ALL_EMPLOYEES_LABEL = 'All employees'
const TYPE_LABEL = 'Leave type'
const ALL_TYPES_LABEL = 'All leave types'
const DATE_FROM_LABEL = 'From'
const DATE_TO_LABEL = 'To'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  status: { type: String, required: true },
  employeeId: { type: String, required: true },
  leaveTypeId: { type: String, required: true },
  dateFrom: { type: String, required: true },
  dateTo: { type: String, required: true },
  employeeOptions: { type: Array, default: () => [] },
  leaveTypeOptions: { type: Array, default: () => [] },
  idPrefix: { type: String, required: true },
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
      <label :for="`${idPrefix}-status`" class="mb-1 block text-sm font-semibold text-ink">{{ STATUS_LABEL }}</label>
      <select
        :id="`${idPrefix}-status`"
        :value="status"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('status', $event.target.value)"
      >
        <option value="">{{ ALL_STATUSES_LABEL }}</option>
        <option v-for="option in LEAVE_REQUEST_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${idPrefix}-employee`" class="mb-1 block text-sm font-semibold text-ink">{{ EMPLOYEE_LABEL }}</label>
      <select
        :id="`${idPrefix}-employee`"
        :value="employeeId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('employeeId', $event.target.value)"
      >
        <option value="">{{ ALL_EMPLOYEES_LABEL }}</option>
        <option v-for="option in employeeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${idPrefix}-type`" class="mb-1 block text-sm font-semibold text-ink">{{ TYPE_LABEL }}</label>
      <select
        :id="`${idPrefix}-type`"
        :value="leaveTypeId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emitFilter('leaveTypeId', $event.target.value)"
      >
        <option value="">{{ ALL_TYPES_LABEL }}</option>
        <option v-for="option in leaveTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <div>
      <label :for="`${idPrefix}-date-from`" class="mb-1 block text-sm font-semibold text-ink">{{ DATE_FROM_LABEL }}</label>
      <input
        :id="`${idPrefix}-date-from`"
        type="date"
        :value="dateFrom"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        @input="emitFilter('dateFrom', $event.target.value)"
      />
    </div>
    <div>
      <label :for="`${idPrefix}-date-to`" class="mb-1 block text-sm font-semibold text-ink">{{ DATE_TO_LABEL }}</label>
      <input
        :id="`${idPrefix}-date-to`"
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
