<script setup>
import { PAYMENT_METHOD_OPTIONS, PAY_BASIS_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { BANK_NAME_MAX_LENGTH } from '@/utils/hrEmployeeForm.js'

const FIELD_ID_PREFIX = 'hr-employee-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const CHECKBOX_CLASS =
  'size-4 rounded-sm border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const ACCOUNT_MAX_LENGTH = 24
const STORED_HINT = 'Leave blank to keep the stored number.'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isCreating: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey.replaceAll('_', '-')
}

function getErrorId(fieldKey) {
  return `${getFieldId(fieldKey)}-error`
}

function getDescribedBy(fieldKey) {
  return getFieldError(fieldKey) ? getErrorId(fieldKey) : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('pay_basis')" class="mb-1 block text-sm font-semibold text-ink">Pay basis <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('pay_basis')"
          :value="modelValue.pay_basis"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('pay_basis'))"
          :aria-describedby="getDescribedBy('pay_basis')"
          @change="updateField('pay_basis', $event.target.value)"
        >
          <option value="">Not set</option>
          <option v-for="option in PAY_BASIS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('pay_basis')" :id="getErrorId('pay_basis')" class="mt-1 text-xs text-danger">{{ getFieldError('pay_basis') }}</p>
      </div>
      <div>
        <label :for="getFieldId('payment_method')" class="mb-1 block text-sm font-semibold text-ink">Payment method <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('payment_method')"
          :value="modelValue.payment_method"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('payment_method'))"
          :aria-describedby="getDescribedBy('payment_method')"
          @change="updateField('payment_method', $event.target.value)"
        >
          <option value="">Not set</option>
          <option v-for="option in PAYMENT_METHOD_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('payment_method')" :id="getErrorId('payment_method')" class="mt-1 text-xs text-danger">{{ getFieldError('payment_method') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2" v-if="modelValue.payment_method === 'bank'">
      <div>
        <label :for="getFieldId('bank_name')" class="mb-1 block text-sm font-semibold text-ink">Bank name <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('bank_name')"
          type="text"
          autocomplete="off"
          :maxlength="BANK_NAME_MAX_LENGTH"
          :value="modelValue.bank_name"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('bank_name'))"
          :aria-describedby="getDescribedBy('bank_name')"
          @input="updateField('bank_name', $event.target.value)"
        />
        <p v-if="getFieldError('bank_name')" :id="getErrorId('bank_name')" class="mt-1 text-xs text-danger">{{ getFieldError('bank_name') }}</p>
      </div>
      <div>
        <label :for="getFieldId('bank_account_no')" class="mb-1 block text-sm font-semibold text-ink">Bank account no.</label>
        <input
          :id="getFieldId('bank_account_no')"
          type="text"
          autocomplete="off"
          :maxlength="ACCOUNT_MAX_LENGTH"
          inputmode="numeric"
          :value="modelValue.bank_account_no"
          :class="INPUT_CLASS"
          class="font-mono"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('bank_account_no'))"
          :aria-describedby="getDescribedBy('bank_account_no')"
          @input="updateField('bank_account_no', $event.target.value)"
        />
        <p v-if="!isCreating && modelValue.has_stored_bank_account" class="mt-1 text-xs text-ink-muted">{{ STORED_HINT }}</p>
        <p v-if="getFieldError('bank_account_no')" :id="getErrorId('bank_account_no')" class="mt-1 text-xs text-danger">{{ getFieldError('bank_account_no') }}</p>
      </div>
    </div>

    <div>
      <label class="flex items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          :checked="modelValue.is_substituted_filing"
          :disabled="isDisabled"
          :class="CHECKBOX_CLASS"
          @change="updateField('is_substituted_filing', $event.target.checked)"
        />
        Substituted filing
      </label>
      <p v-if="getFieldError('is_substituted_filing')" :id="getErrorId('is_substituted_filing')" class="mt-1 text-xs text-danger">{{ getFieldError('is_substituted_filing') }}</p>
    </div>

    <div>
      <label class="flex items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          :checked="modelValue.is_minimum_wage_earner"
          :disabled="isDisabled"
          :class="CHECKBOX_CLASS"
          @change="updateField('is_minimum_wage_earner', $event.target.checked)"
        />
        Minimum wage earner
      </label>
      <p v-if="getFieldError('is_minimum_wage_earner')" :id="getErrorId('is_minimum_wage_earner')" class="mt-1 text-xs text-danger">{{ getFieldError('is_minimum_wage_earner') }}</p>
    </div>
  </div>
</template>
