<script setup>
import { CORRECTION_REASON_MAX_LENGTH } from '@/utils/timeCorrectionForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'payroll-adjustment-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  employeeOptions: { type: Array, default: () => [] },
  typeOptions: { type: Array, default: () => [] },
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
        <option value="">Choose an employee</option>
        <option v-for="option in employeeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'employee_id')" :id="getErrorId('employee_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'employee_id') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('pay_item_type_id')" class="mb-1 block text-sm font-semibold text-ink">Type</label>
      <select
        :id="getFieldId('pay_item_type_id')"
        :value="modelValue.pay_item_type_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'pay_item_type_id'))"
        :aria-describedby="getDescribedBy('pay_item_type_id')"
        @change="updateField('pay_item_type_id', $event.target.value)"
      >
        <option value="">Choose a type</option>
        <option v-for="option in typeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'pay_item_type_id')" :id="getErrorId('pay_item_type_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'pay_item_type_id') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('amount')" class="mb-1 block text-sm font-semibold text-ink">Amount</label>
      <div class="flex items-center gap-2">
        <span class="text-sm text-ink-muted" aria-hidden="true">₱</span>
        <input
          :id="getFieldId('amount')"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :value="modelValue.amount"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amount'))"
          :aria-describedby="getDescribedBy('amount')"
          @input="updateField('amount', $event.target.value)"
        />
      </div>
      <p v-if="getFirstFieldError(fieldErrors, 'amount')" :id="getErrorId('amount')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'amount') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('reason')" class="mb-1 block text-sm font-semibold text-ink">Reason</label>
      <textarea
        :id="getFieldId('reason')"
        :value="modelValue.reason"
        rows="3"
        :maxlength="CORRECTION_REASON_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'reason'))"
        :aria-describedby="getDescribedBy('reason')"
        @input="updateField('reason', $event.target.value)"
      ></textarea>
      <p v-if="getFirstFieldError(fieldErrors, 'reason')" :id="getErrorId('reason')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'reason') }}
      </p>
    </div>
  </div>
</template>
