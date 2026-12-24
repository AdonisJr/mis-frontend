<script setup>
import { DOCUMENT_TYPE_DESCRIPTION_MAX_LENGTH, DOCUMENT_TYPE_NAME_MAX_LENGTH } from '@/utils/hrDocumentTypeForm.js'

const FIELD_ID_PREFIX = 'hr-document-type-'
const VISIBLE_LABEL = 'Employees can download documents of this type'
const CHECKBOX_CLASS =
  'size-4 rounded-sm border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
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
        :maxlength="DOCUMENT_TYPE_NAME_MAX_LENGTH"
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
      <label :for="getFieldId('description')" class="mb-1 block text-sm font-semibold text-ink">Description <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('description')"
        rows="2"
        :maxlength="DOCUMENT_TYPE_DESCRIPTION_MAX_LENGTH"
        :value="modelValue.description"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('description'))"
        :aria-describedby="getDescribedBy('description')"
        @input="updateField('description', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('description')" :id="getErrorId('description')" class="mt-1 text-xs text-danger">{{ getFieldError('description') }}</p>
    </div>
    <div>
      <label class="inline-flex items-center gap-2 text-sm text-ink">
        <input
          :id="getFieldId('is_employee_visible')"
          type="checkbox"
          :class="CHECKBOX_CLASS"
          :checked="modelValue.is_employee_visible === true"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('is_employee_visible'))"
          :aria-describedby="getDescribedBy('is_employee_visible')"
          @change="updateField('is_employee_visible', $event.target.checked)"
        />
        {{ VISIBLE_LABEL }}
      </label>
      <p v-if="getFieldError('is_employee_visible')" :id="getErrorId('is_employee_visible')" class="mt-1 text-xs text-danger">{{ getFieldError('is_employee_visible') }}</p>
    </div>
  </div>
</template>
