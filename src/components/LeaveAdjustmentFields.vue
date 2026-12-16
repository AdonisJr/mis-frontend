<script setup>
import { CORRECTION_REASON_MAX_LENGTH } from '@/utils/timeCorrectionForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'leave-adjustment-'
const CHOOSE_TYPE_LABEL = 'Choose a leave type'
const AMOUNT_HINT = 'Use a minus sign to deduct, e.g. -1.5.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  leaveTypeOptions: { type: Array, default: () => [] },
  yearOptions: { type: Array, default: () => [] },
  employeeText: { type: String, default: '' },
  isContextFixed: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
  warningText: { type: String, default: '' },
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
      <span class="mb-1 block text-sm font-semibold text-ink">Employee</span>
      <p class="text-sm text-ink">{{ employeeText }}</p>
      <p v-if="getFirstFieldError(fieldErrors, 'employee_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'employee_id') }}
      </p>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('leave_type_id')" class="mb-1 block text-sm font-semibold text-ink">Leave type</label>
        <select
          :id="getFieldId('leave_type_id')"
          :value="modelValue.leave_type_id"
          :class="INPUT_CLASS"
          :disabled="isDisabled || isContextFixed"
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
      <div>
        <label :for="getFieldId('year')" class="mb-1 block text-sm font-semibold text-ink">Year</label>
        <select
          :id="getFieldId('year')"
          :value="modelValue.year"
          :class="INPUT_CLASS"
          :disabled="isDisabled || isContextFixed"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'year'))"
          :aria-describedby="getDescribedBy('year')"
          @change="updateField('year', $event.target.value)"
        >
          <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
        </select>
        <p v-if="getFirstFieldError(fieldErrors, 'year')" :id="getErrorId('year')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'year') }}
        </p>
      </div>
    </div>
    <div>
      <label :for="getFieldId('amount')" class="mb-1 block text-sm font-semibold text-ink">Amount (days)</label>
      <input
        :id="getFieldId('amount')"
        type="text"
        inputmode="decimal"
        :value="modelValue.amount"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amount'))"
        :aria-describedby="getDescribedBy('amount')"
        @input="updateField('amount', $event.target.value)"
      />
      <p class="mt-1 text-xs text-ink-muted">{{ AMOUNT_HINT }}</p>
      <p v-if="warningText" class="mt-1 text-xs text-warning" role="status">{{ warningText }}</p>
      <p v-if="getFirstFieldError(fieldErrors, 'amount')" :id="getErrorId('amount')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'amount') }}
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
