<script setup>
import { PAYMENT_REFERENCE_MAX_LENGTH } from '@/utils/payrollPaymentForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'payroll-payment-'
const NO_PICKER_NOTE = 'Paid from the account mapped to Cash in bank.'
const ACCOUNT_PLACEHOLDER = 'Select account…'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  accountOptions: { type: Array, default: () => [] },
  isAccountPickerShown: { type: Boolean, default: false },
  isDisabled: { type: Boolean, default: false },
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
      <label :for="getFieldId('payment_date')" :class="LABEL_CLASS">Payment date</label>
      <input
        :id="getFieldId('payment_date')"
        type="date"
        :value="modelValue.payment_date"
        :min="modelValue.payDate"
        :max="modelValue.today"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'payment_date'))"
        :aria-describedby="getDescribedBy('payment_date')"
        @input="updateField('payment_date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'payment_date')" :id="getErrorId('payment_date')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'payment_date') }}
      </p>
    </div>

    <div>
      <template v-if="isAccountPickerShown">
        <label :for="getFieldId('bank_account_id')" :class="LABEL_CLASS">Pay from account</label>
        <select
          :id="getFieldId('bank_account_id')"
          :value="modelValue.bank_account_id"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'bank_account_id'))"
          :aria-describedby="getDescribedBy('bank_account_id')"
          @change="updateField('bank_account_id', $event.target.value)"
        >
          <option value="">{{ ACCOUNT_PLACEHOLDER }}</option>
          <option v-for="accountOption in accountOptions" :key="accountOption.value" :value="accountOption.value">
            {{ accountOption.label }}
          </option>
        </select>
      </template>
      <template v-else>
        <span :class="LABEL_CLASS">Pay from account</span>
        <p class="text-sm text-ink-muted">{{ NO_PICKER_NOTE }}</p>
      </template>
      <p v-if="getFirstFieldError(fieldErrors, 'bank_account_id')" :id="getErrorId('bank_account_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'bank_account_id') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('bank_reference')" :class="LABEL_CLASS">Bank reference</label>
      <input
        :id="getFieldId('bank_reference')"
        type="text"
        autocomplete="off"
        :maxlength="PAYMENT_REFERENCE_MAX_LENGTH"
        :value="modelValue.bank_reference"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'bank_reference'))"
        :aria-describedby="getDescribedBy('bank_reference')"
        @input="updateField('bank_reference', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'bank_reference')" :id="getErrorId('bank_reference')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'bank_reference') }}
      </p>
    </div>
  </div>
</template>
