<script setup>
import { CORRECTION_REASON_MAX_LENGTH } from '@/utils/timeCorrectionForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'overtime-request-'
const CHOOSE_EMPLOYEE_LABEL = 'Choose an employee'
const HOURS_HINT = 'Paid overtime is the lesser of the approved hours and the time worked past the schedule.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  employeeOptions: { type: Array, default: () => [] },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isEmployeeFixed: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey.replaceAll('_', '-')
}

function getErrorId(fieldKey) {
  return `${getFieldId(fieldKey)}-error`
}

function getDescribedBy(fieldKey) {
  return getFirstFieldError(props.fieldErrors, fieldKey) ? getErrorId(fieldKey) : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('employee_id')" class="mb-1 block text-sm font-semibold text-ink">Employee</label>
      <select
        :id="getFieldId('employee_id')"
        :value="modelValue.employee_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled || isEmployeeFixed"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'employee_id'))"
        :aria-describedby="getDescribedBy('employee_id')"
        @change="updateField('employee_id', $event.target.value)"
      >
        <option value="">{{ CHOOSE_EMPLOYEE_LABEL }}</option>
        <option v-for="option in employeeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'employee_id')" :id="getErrorId('employee_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'employee_id') }}
      </p>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('date')" class="mb-1 block text-sm font-semibold text-ink">Date</label>
        <input
          :id="getFieldId('date')"
          type="date"
          :value="modelValue.date"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'date'))"
          :aria-describedby="getDescribedBy('date')"
          @input="updateField('date', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'date')" :id="getErrorId('date')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'date') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('hours')" class="mb-1 block text-sm font-semibold text-ink">Hours</label>
        <input
          :id="getFieldId('hours')"
          type="text"
          inputmode="decimal"
          :value="modelValue.hours"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'hours'))"
          :aria-describedby="getDescribedBy('hours')"
          @input="updateField('hours', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'hours')" :id="getErrorId('hours')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'hours') }}
        </p>
      </div>
    </div>
    <p class="text-xs text-ink-muted">{{ HOURS_HINT }}</p>
    <div>
      <label :for="getFieldId('reason')" class="mb-1 block text-sm font-semibold text-ink">Reason</label>
      <textarea
        :id="getFieldId('reason')"
        rows="3"
        :maxlength="CORRECTION_REASON_MAX_LENGTH"
        :value="modelValue.reason"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'reason'))"
        :aria-describedby="getDescribedBy('reason')"
        @input="updateField('reason', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'reason')" :id="getErrorId('reason')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'reason') }}
      </p>
    </div>
  </div>
</template>
