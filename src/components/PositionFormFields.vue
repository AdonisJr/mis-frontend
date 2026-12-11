<script setup>
import { POSITION_TITLE_MAX_LENGTH } from '@/utils/positionForm.js'

const FIELD_ID_PREFIX = 'position-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  departmentOptions: { type: Array, default: () => [] },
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
      <label :for="getFieldId('title')" class="mb-1 block text-sm font-semibold text-ink">Title</label>
      <input
        :id="getFieldId('title')"
        type="text"
        autocomplete="off"
        :maxlength="POSITION_TITLE_MAX_LENGTH"
        :value="modelValue.title"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('title'))"
        :aria-describedby="getDescribedBy('title')"
        @input="updateField('title', $event.target.value)"
      />
      <p v-if="getFieldError('title')" :id="getErrorId('title')" class="mt-1 text-xs text-danger">{{ getFieldError('title') }}</p>
    </div>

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
  </div>
</template>
