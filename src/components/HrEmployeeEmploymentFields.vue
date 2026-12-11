<script setup>
import { EMPLOYMENT_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'

const FIELD_ID_PREFIX = 'hr-employee-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const EDITABLE_STATUS_OPTIONS = EMPLOYMENT_STATUS_OPTIONS.filter((option) => option.value !== 'separated')

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  departmentOptions: { type: Array, default: () => [] },
  positionOptions: { type: Array, default: () => [] },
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
        <label :for="getFieldId('employment_type')" class="mb-1 block text-sm font-semibold text-ink">Employment type</label>
        <select
          :id="getFieldId('employment_type')"
          :value="modelValue.employment_type"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('employment_type'))"
          :aria-describedby="getDescribedBy('employment_type')"
          @change="updateField('employment_type', $event.target.value)"
        >
          <option value="">Choose…</option>
          <option v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('employment_type')" :id="getErrorId('employment_type')" class="mt-1 text-xs text-danger">{{ getFieldError('employment_type') }}</p>
      </div>
      <div v-if="!isCreating">
        <label :for="getFieldId('employment_status')" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select
          :id="getFieldId('employment_status')"
          :value="modelValue.employment_status"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('employment_status'))"
          :aria-describedby="getDescribedBy('employment_status')"
          @change="updateField('employment_status', $event.target.value)"
        >
          <option value="">Choose…</option>
          <option v-for="option in EDITABLE_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('employment_status')" :id="getErrorId('employment_status')" class="mt-1 text-xs text-danger">{{ getFieldError('employment_status') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('department_id')" class="mb-1 block text-sm font-semibold text-ink">Department <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('department_id')"
          :value="modelValue.department_id"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('department_id'))"
          :aria-describedby="getDescribedBy('department_id')"
          @change="updateField('department_id', $event.target.value)"
        >
          <option value="">No department</option>
          <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('department_id')" :id="getErrorId('department_id')" class="mt-1 text-xs text-danger">{{ getFieldError('department_id') }}</p>
      </div>
      <div>
        <label :for="getFieldId('position_id')" class="mb-1 block text-sm font-semibold text-ink">Position <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('position_id')"
          :value="modelValue.position_id"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('position_id'))"
          :aria-describedby="getDescribedBy('position_id')"
          @change="updateField('position_id', $event.target.value)"
        >
          <option value="">No position</option>
          <option v-for="option in positionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('position_id')" :id="getErrorId('position_id')" class="mt-1 text-xs text-danger">{{ getFieldError('position_id') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('hire_date')" class="mb-1 block text-sm font-semibold text-ink">Hire date</label>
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
        <p v-if="getFieldError('hire_date')" :id="getErrorId('hire_date')" class="mt-1 text-xs text-danger">{{ getFieldError('hire_date') }}</p>
      </div>
      <div>
        <label :for="getFieldId('regularization_date')" class="mb-1 block text-sm font-semibold text-ink">Regularization date <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('regularization_date')"
          type="date"
          :value="modelValue.regularization_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('regularization_date'))"
          :aria-describedby="getDescribedBy('regularization_date')"
          @input="updateField('regularization_date', $event.target.value)"
        />
        <p v-if="getFieldError('regularization_date')" :id="getErrorId('regularization_date')" class="mt-1 text-xs text-danger">{{ getFieldError('regularization_date') }}</p>
      </div>
    </div>
  </div>
</template>
