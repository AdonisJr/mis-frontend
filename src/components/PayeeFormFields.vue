<script setup>
import { PAYEE_FIELD_LABELS } from '@/utils/payeeForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

// error keys are the server field names; form keys are the camelCase form fields
const TEXT_FIELDS = Object.freeze([
  { formKey: 'name', errorKey: 'name', maxLength: 150, isOptional: false },
  { formKey: 'tin', errorKey: 'tin', maxLength: 20, isOptional: true },
  { formKey: 'address', errorKey: 'address', maxLength: 255, isOptional: true },
  { formKey: 'contactNo', errorKey: 'contact_no', maxLength: 30, isOptional: true },
  { formKey: 'email', errorKey: 'email', maxLength: 150, isOptional: true },
])
const ACCOUNT_FORM_KEY = 'defaultExpenseAccountId'
const ACCOUNT_ERROR_KEY = 'default_expense_account_id'
const NO_ACCOUNT_LABEL = 'None'
const OPTIONAL_SUFFIX = ' (optional)'
const FIELD_ID_PREFIX = 'payee-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  accountOptions: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldLabel(textField) {
  return PAYEE_FIELD_LABELS[textField.errorKey] + (textField.isOptional ? OPTIONAL_SUFFIX : '')
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey
}

function getFieldError(errorKey) {
  return getFirstFieldError(props.fieldErrors, errorKey)
}

function getDescribedBy(errorKey) {
  return getFieldError(errorKey) ? `${getFieldId(errorKey)}-error` : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="textField in TEXT_FIELDS" :key="textField.formKey">
      <label :for="getFieldId(textField.formKey)" class="mb-1 block text-sm font-semibold text-ink">
        {{ getFieldLabel(textField) }}
      </label>
      <input
        :id="getFieldId(textField.formKey)"
        type="text"
        autocomplete="off"
        :maxlength="textField.maxLength"
        :value="modelValue[textField.formKey]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError(textField.errorKey))"
        :aria-describedby="getDescribedBy(textField.errorKey)"
        @input="updateField(textField.formKey, $event.target.value)"
      />
      <p v-if="getFieldError(textField.errorKey)" :id="`${getFieldId(textField.formKey)}-error`" class="mt-1 text-xs text-danger">
        {{ getFieldError(textField.errorKey) }}
      </p>
    </div>

    <div>
      <label :for="getFieldId(ACCOUNT_FORM_KEY)" class="mb-1 block text-sm font-semibold text-ink">
        {{ PAYEE_FIELD_LABELS[ACCOUNT_ERROR_KEY] + OPTIONAL_SUFFIX }}
      </label>
      <select
        :id="getFieldId(ACCOUNT_FORM_KEY)"
        :value="modelValue[ACCOUNT_FORM_KEY]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError(ACCOUNT_ERROR_KEY))"
        @change="updateField(ACCOUNT_FORM_KEY, $event.target.value)"
      >
        <option value="">{{ NO_ACCOUNT_LABEL }}</option>
        <option v-for="accountOption in accountOptions" :key="accountOption.value" :value="accountOption.value">
          {{ accountOption.label }}
        </option>
      </select>
      <p v-if="getFieldError(ACCOUNT_ERROR_KEY)" class="mt-1 text-xs text-danger">{{ getFieldError(ACCOUNT_ERROR_KEY) }}</p>
    </div>
  </div>
</template>
