<script setup>
import { PASSWORD_MIN_LENGTH } from '@/utils/employeeForm.js'

const FIELD_ID_PREFIX = 'staff-password-'
const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters.`
const HINT_ID = `${FIELD_ID_PREFIX}hint`
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const FIELDS = Object.freeze([
  { key: 'current_password', label: 'Current password', autocomplete: 'current-password' },
  { key: 'password', label: 'New password', autocomplete: 'new-password' },
  { key: 'password_confirmation', label: 'Confirm new password', autocomplete: 'new-password' },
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
  const describedByIds = []
  if (fieldKey === 'password') describedByIds.push(HINT_ID)
  if (getFieldError(fieldKey)) describedByIds.push(getErrorId(fieldKey))
  return describedByIds.length === 0 ? undefined : describedByIds.join(' ')
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="field in FIELDS" :key="field.key">
      <label :for="getFieldId(field.key)" class="mb-1 block text-sm font-semibold text-ink">{{ field.label }}</label>
      <input
        :id="getFieldId(field.key)"
        type="password"
        :autocomplete="field.autocomplete"
        :value="modelValue[field.key]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError(field.key))"
        :aria-describedby="getDescribedBy(field.key)"
        @input="updateField(field.key, $event.target.value)"
      />
      <p v-if="field.key === 'password'" :id="HINT_ID" class="mt-1 text-xs text-ink-muted">{{ PASSWORD_HINT }}</p>
      <p v-if="getFieldError(field.key)" :id="getErrorId(field.key)" class="mt-1 text-xs text-danger">
        {{ getFieldError(field.key) }}
      </p>
    </div>
  </div>
</template>
