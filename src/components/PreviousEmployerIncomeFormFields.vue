<script setup>
import { EMPLOYER_NAME_MAX_LENGTH, EMPLOYER_TIN_MAX_LENGTH } from '@/utils/previousEmployerIncomeForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'previous-employer-income-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const AMOUNT_FIELDS = Object.freeze([
  { key: 'taxable_compensation', label: 'Taxable compensation' },
  { key: 'non_taxable_compensation', label: 'Non-taxable compensation' },
  { key: 'tax_withheld', label: 'Tax withheld' },
])

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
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
  <div class="grid gap-4 sm:grid-cols-2">
    <div>
      <label :for="getFieldId('year')" class="mb-1 block text-sm font-semibold text-ink">Year</label>
      <input
        :id="getFieldId('year')"
        type="text"
        inputmode="numeric"
        :value="modelValue.year"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'year'))"
        :aria-describedby="getDescribedBy('year')"
        @input="updateField('year', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'year')" :id="getErrorId('year')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'year') }}</p>
    </div>
    <div>
      <label :for="getFieldId('employer_name')" class="mb-1 block text-sm font-semibold text-ink">Employer name</label>
      <input
        :id="getFieldId('employer_name')"
        type="text"
        :maxlength="EMPLOYER_NAME_MAX_LENGTH"
        :value="modelValue.employer_name"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'employer_name'))"
        :aria-describedby="getDescribedBy('employer_name')"
        @input="updateField('employer_name', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'employer_name')" :id="getErrorId('employer_name')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'employer_name') }}</p>
    </div>
    <div>
      <label :for="getFieldId('employer_tin')" class="mb-1 block text-sm font-semibold text-ink">Employer TIN (optional)</label>
      <input
        :id="getFieldId('employer_tin')"
        type="text"
        :maxlength="EMPLOYER_TIN_MAX_LENGTH"
        :value="modelValue.employer_tin"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'employer_tin'))"
        :aria-describedby="getDescribedBy('employer_tin')"
        @input="updateField('employer_tin', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'employer_tin')" :id="getErrorId('employer_tin')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'employer_tin') }}</p>
    </div>
    <div v-for="amountField in AMOUNT_FIELDS" :key="amountField.key">
      <label :for="getFieldId(amountField.key)" class="mb-1 block text-sm font-semibold text-ink">{{ amountField.label }}</label>
      <input
        :id="getFieldId(amountField.key)"
        type="text"
        inputmode="decimal"
        :value="modelValue[amountField.key]"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, amountField.key))"
        :aria-describedby="getDescribedBy(amountField.key)"
        @input="updateField(amountField.key, $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, amountField.key)" :id="getErrorId(amountField.key)" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, amountField.key) }}
      </p>
    </div>
  </div>
</template>
