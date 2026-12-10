<script setup>
import { VOUCHER_METHOD_OPTIONS } from '@/utils/disbursementVoucherDisplay.js'
import {
  ATC_CODE_MAX_LENGTH,
  PARTICULARS_MAX_LENGTH,
  VOUCHER_REFERENCE_MAX_LENGTH,
} from '@/utils/disbursementVoucherForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const PAYEE_PLACEHOLDER = 'Select payee…'
const SOURCE_PLACEHOLDER = 'Select source account…'
const AMOUNT_MAX_LENGTH = 16
const FIELD_ID_PREFIX = 'voucher-'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
// formKey is the form property, errorKey the server field name
const TEXT_FIELDS = Object.freeze([
  { formKey: 'referenceNo', errorKey: 'reference_no', label: 'Reference no. (optional)', maxLength: VOUCHER_REFERENCE_MAX_LENGTH },
  { formKey: 'withholdingAmount', errorKey: 'withholding_tax_amount', label: 'Withholding tax (optional)', maxLength: AMOUNT_MAX_LENGTH },
  { formKey: 'atcCode', errorKey: 'atc_code', label: 'ATC code (optional)', maxLength: ATC_CODE_MAX_LENGTH },
])

const props = defineProps({
  modelValue: { type: Object, required: true },
  payeeOptions: { type: Array, required: true },
  sourceAccountOptions: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['change-payee', 'change-method', 'pick-source-account', 'update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(errorKey) {
  return getFirstFieldError(props.fieldErrors, errorKey)
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey
}

function getDescribedBy(errorKey) {
  return getFieldError(errorKey) ? `${getFieldId(errorKey)}-error` : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('payee_id')" :class="LABEL_CLASS">Payee</label>
        <select
          :id="getFieldId('payee_id')"
          :value="modelValue.payeeId"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('payee_id'))"
          :aria-describedby="getDescribedBy('payee_id')"
          @change="emit('change-payee', $event.target.value)"
        >
          <option value="" disabled>{{ PAYEE_PLACEHOLDER }}</option>
          <option v-for="payeeOption in payeeOptions" :key="payeeOption.value" :value="payeeOption.value">
            {{ payeeOption.label }}
          </option>
        </select>
        <p v-if="getFieldError('payee_id')" :id="getFieldId('payee_id-error')" :class="ERROR_CLASS">{{ getFieldError('payee_id') }}</p>
      </div>
      <div>
        <label :for="getFieldId('voucher_date')" :class="LABEL_CLASS">Voucher date</label>
        <input
          :id="getFieldId('voucher_date')"
          type="date"
          :value="modelValue.voucherDate"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('voucher_date'))"
          :aria-describedby="getDescribedBy('voucher_date')"
          @input="updateField('voucherDate', $event.target.value)"
        />
        <p v-if="getFieldError('voucher_date')" :id="getFieldId('voucher_date-error')" :class="ERROR_CLASS">
          {{ getFieldError('voucher_date') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('payment_method')" :class="LABEL_CLASS">Payment method</label>
        <select
          :id="getFieldId('payment_method')"
          :value="modelValue.paymentMethod"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('payment_method'))"
          :aria-describedby="getDescribedBy('payment_method')"
          @change="emit('change-method', $event.target.value)"
        >
          <option v-for="methodOption in VOUCHER_METHOD_OPTIONS" :key="methodOption.value" :value="methodOption.value">
            {{ methodOption.label }}
          </option>
        </select>
        <p v-if="getFieldError('payment_method')" :id="getFieldId('payment_method-error')" :class="ERROR_CLASS">
          {{ getFieldError('payment_method') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('source_account_id')" :class="LABEL_CLASS">Source account</label>
        <select
          :id="getFieldId('source_account_id')"
          :value="modelValue.sourceAccountId"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('source_account_id'))"
          :aria-describedby="getDescribedBy('source_account_id')"
          @change="emit('pick-source-account', $event.target.value)"
        >
          <option value="">{{ SOURCE_PLACEHOLDER }}</option>
          <option v-for="accountOption in sourceAccountOptions" :key="accountOption.value" :value="accountOption.value">
            {{ accountOption.label }}
          </option>
        </select>
        <p v-if="getFieldError('source_account_id')" :id="getFieldId('source_account_id-error')" :class="ERROR_CLASS">
          {{ getFieldError('source_account_id') }}
        </p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('particulars')" :class="LABEL_CLASS">Particulars</label>
      <textarea
        :id="getFieldId('particulars')"
        rows="2"
        :maxlength="PARTICULARS_MAX_LENGTH"
        :value="modelValue.particulars"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('particulars'))"
        :aria-describedby="getDescribedBy('particulars')"
        @input="updateField('particulars', $event.target.value)"
      />
      <p v-if="getFieldError('particulars')" :id="getFieldId('particulars-error')" :class="ERROR_CLASS">
        {{ getFieldError('particulars') }}
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-3">
      <div v-for="textField in TEXT_FIELDS" :key="textField.formKey">
        <label :for="getFieldId(textField.errorKey)" :class="LABEL_CLASS">{{ textField.label }}</label>
        <input
          :id="getFieldId(textField.errorKey)"
          type="text"
          autocomplete="off"
          :inputmode="textField.formKey === 'withholdingAmount' ? 'decimal' : undefined"
          :maxlength="textField.maxLength"
          :value="modelValue[textField.formKey]"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError(textField.errorKey))"
          :aria-describedby="getDescribedBy(textField.errorKey)"
          @input="updateField(textField.formKey, $event.target.value)"
        />
        <p v-if="getFieldError(textField.errorKey)" :id="getFieldId(textField.errorKey + '-error')" :class="ERROR_CLASS">
          {{ getFieldError(textField.errorKey) }}
        </p>
      </div>
    </div>
  </div>
</template>
