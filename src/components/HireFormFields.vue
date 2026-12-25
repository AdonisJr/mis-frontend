<script setup>
import { EMPLOYMENT_TYPE_OPTIONS, PAY_BASIS_OPTIONS } from '@/utils/hrEmployeeDisplay.js'

const FIELD_ID_PREFIX = 'hire-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  positionOptions: { type: Array, default: () => [] },
  departmentOptions: { type: Array, default: () => [] },
  templateOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const SELECT_FIELDS = Object.freeze([
  { key: 'position_id', label: 'Position', emptyLabel: 'Choose…', optionsName: 'position' },
  { key: 'department_id', label: 'Department', emptyLabel: 'None', optionsName: 'department' },
  { key: 'employment_type', label: 'Employment type', emptyLabel: 'Choose…', optionsName: 'type' },
  { key: 'pay_basis', label: 'Pay basis', emptyLabel: 'Choose…', optionsName: 'basis' },
  { key: 'onboarding_template_id', label: 'Onboarding checklist', emptyLabel: 'No checklist', optionsName: 'template' },
])

function listOptions(optionsName) {
  if (optionsName === 'position') return props.positionOptions
  if (optionsName === 'department') return props.departmentOptions
  if (optionsName === 'template') return props.templateOptions
  return optionsName === 'type' ? EMPLOYMENT_TYPE_OPTIONS : PAY_BASIS_OPTIONS
}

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
        <label :for="getFieldId('hire_date')" :class="LABEL_CLASS">Hire date</label>
        <input
          :id="getFieldId('hire_date')"
          type="date"
          :value="modelValue.hire_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('hire_date'))"
          :aria-describedby="getDescribedBy('hire_date')"
          @input="updateField('hire_date', $event.target.value)"
        />
        <p v-if="getFieldError('hire_date')" :id="getErrorId('hire_date')" :class="ERROR_CLASS">{{ getFieldError('hire_date') }}</p>
      </div>
      <div>
        <label :for="getFieldId('rate')" :class="LABEL_CLASS">Rate</label>
        <input
          :id="getFieldId('rate')"
          type="text"
          inputmode="decimal"
          :value="modelValue.rate"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('rate'))"
          :aria-describedby="getDescribedBy('rate')"
          @input="updateField('rate', $event.target.value)"
        />
        <p v-if="getFieldError('rate')" :id="getErrorId('rate')" :class="ERROR_CLASS">{{ getFieldError('rate') }}</p>
      </div>
    </div>

    <div v-for="selectField in SELECT_FIELDS" :key="selectField.key">
      <label :for="getFieldId(selectField.key)" :class="LABEL_CLASS">{{ selectField.label }}</label>
      <select
        :id="getFieldId(selectField.key)"
        :value="modelValue[selectField.key]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError(selectField.key))"
        :aria-describedby="getDescribedBy(selectField.key)"
        @change="updateField(selectField.key, $event.target.value)"
      >
        <option value="">{{ selectField.emptyLabel }}</option>
        <option v-for="option in listOptions(selectField.optionsName)" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFieldError(selectField.key)" :id="getErrorId(selectField.key)" :class="ERROR_CLASS">{{ getFieldError(selectField.key) }}</p>
    </div>
  </div>
</template>
