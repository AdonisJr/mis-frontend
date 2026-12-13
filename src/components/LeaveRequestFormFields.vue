<script setup>
import { HALF_DAY_PORTION_OPTIONS } from '@/utils/leaveDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'
import { CORRECTION_REASON_MAX_LENGTH } from '@/utils/timeCorrectionForm.js'

const FIELD_ID_PREFIX = 'leave-request-'
const CHOOSE_EMPLOYEE_LABEL = 'Choose an employee'
const CHOOSE_TYPE_LABEL = 'Choose a leave type'
const WHOLE_DAY_LABEL = 'Whole day'
const CONFIRMATION_LABEL = 'The employee qualifies for this leave type (HR confirmed)'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  employeeOptions: { type: Array, default: () => [] },
  leaveTypeOptions: { type: Array, default: () => [] },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isEmployeeFixed: { type: Boolean, default: false },
  canPickHalfDay: { type: Boolean, default: false },
  isConfirmationShown: { type: Boolean, default: false },
  dayCountText: { type: String, default: '' },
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
    <div>
      <label :for="getFieldId('leave_type_id')" class="mb-1 block text-sm font-semibold text-ink">Leave type</label>
      <select
        :id="getFieldId('leave_type_id')"
        :value="modelValue.leave_type_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'leave_type_id'))"
        :aria-describedby="getDescribedBy('leave_type_id')"
        @change="updateField('leave_type_id', $event.target.value)"
      >
        <option value="">{{ CHOOSE_TYPE_LABEL }}</option>
        <option v-for="option in leaveTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'leave_type_id')" :id="getErrorId('leave_type_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'leave_type_id') }}
      </p>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('start_date')" class="mb-1 block text-sm font-semibold text-ink">Start date</label>
        <input
          :id="getFieldId('start_date')"
          type="date"
          :value="modelValue.start_date"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'start_date'))"
          :aria-describedby="getDescribedBy('start_date')"
          @input="updateField('start_date', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'start_date')" :id="getErrorId('start_date')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'start_date') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('end_date')" class="mb-1 block text-sm font-semibold text-ink">End date</label>
        <input
          :id="getFieldId('end_date')"
          type="date"
          :value="modelValue.end_date"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'end_date'))"
          :aria-describedby="getDescribedBy('end_date')"
          @input="updateField('end_date', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'end_date')" :id="getErrorId('end_date')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'end_date') }}
        </p>
      </div>
    </div>
    <div v-if="canPickHalfDay">
      <label :for="getFieldId('half_day_portion')" class="mb-1 block text-sm font-semibold text-ink">Half day</label>
      <select
        :id="getFieldId('half_day_portion')"
        :value="modelValue.half_day_portion"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'half_day_portion'))"
        :aria-describedby="getDescribedBy('half_day_portion')"
        @change="updateField('half_day_portion', $event.target.value)"
      >
        <option value="">{{ WHOLE_DAY_LABEL }}</option>
        <option v-for="option in HALF_DAY_PORTION_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'half_day_portion')" :id="getErrorId('half_day_portion')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'half_day_portion') }}
      </p>
    </div>
    <p v-if="dayCountText" class="rounded-md bg-accent-soft px-3 py-2 text-sm tabular-nums text-ink" role="status">{{ dayCountText }}</p>
    <div v-if="isConfirmationShown">
      <label class="flex items-center gap-2 text-sm text-ink">
        <input
          :id="getFieldId('is_confirmed')"
          type="checkbox"
          :checked="modelValue.is_confirmed"
          :disabled="isDisabled"
          class="size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'is_confirmed'))"
          :aria-describedby="getDescribedBy('is_confirmed')"
          @change="updateField('is_confirmed', $event.target.checked)"
        />
        {{ CONFIRMATION_LABEL }}
      </label>
      <p v-if="getFirstFieldError(fieldErrors, 'is_confirmed')" :id="getErrorId('is_confirmed')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'is_confirmed') }}
      </p>
    </div>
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
