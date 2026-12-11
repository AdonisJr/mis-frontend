<script setup>
import { DEPARTMENT_CODE_MAX_LENGTH, DEPARTMENT_NAME_MAX_LENGTH } from '@/utils/departmentForm.js'

const FIELD_ID_PREFIX = 'department-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  headOptions: { type: Array, default: () => [] },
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
    <div>
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        autocomplete="off"
        :maxlength="DEPARTMENT_NAME_MAX_LENGTH"
        :value="modelValue.name"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('name'))"
        :aria-describedby="getDescribedBy('name')"
        @input="updateField('name', $event.target.value)"
      />
      <p v-if="getFieldError('name')" :id="getErrorId('name')" class="mt-1 text-xs text-danger">{{ getFieldError('name') }}</p>
    </div>

    <div>
      <label :for="getFieldId('code')" class="mb-1 block text-sm font-semibold text-ink">Code <span class="font-normal text-ink-muted">(optional)</span></label>
      <input
        :id="getFieldId('code')"
        type="text"
        autocomplete="off"
        :maxlength="DEPARTMENT_CODE_MAX_LENGTH"
        :value="modelValue.code"
        :class="INPUT_CLASS"
        class="font-mono"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('code'))"
        :aria-describedby="getDescribedBy('code')"
        @input="updateField('code', $event.target.value)"
      />
      <p v-if="getFieldError('code')" :id="getErrorId('code')" class="mt-1 text-xs text-danger">{{ getFieldError('code') }}</p>
    </div>

    <div>
      <label :for="getFieldId('head_employee_id')" class="mb-1 block text-sm font-semibold text-ink">Head <span class="font-normal text-ink-muted">(optional)</span></label>
      <select
        :id="getFieldId('head_employee_id')"
        :value="modelValue.head_employee_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('head_employee_id'))"
        :aria-describedby="getDescribedBy('head_employee_id')"
        @change="updateField('head_employee_id', $event.target.value)"
      >
        <option value="">No head</option>
        <option v-for="option in headOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFieldError('head_employee_id')" :id="getErrorId('head_employee_id')" class="mt-1 text-xs text-danger">{{ getFieldError('head_employee_id') }}</p>
    </div>
  </div>
</template>
