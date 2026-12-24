<script setup>
import { EMPLOYER_PROFILE_FIELDS } from '@/utils/employerProfileForm.js'

const FIELD_ID_PREFIX = 'employer-profile-'
const OPTIONAL_SUFFIX = ' (optional)'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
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
  return FIELD_ID_PREFIX + fieldKey
}
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <div v-for="field in EMPLOYER_PROFILE_FIELDS" :key="field.key">
      <label :for="getFieldId(field.key)" :class="LABEL_CLASS">
        {{ field.label }}<span v-if="!field.isRequired" class="font-normal text-ink-muted">{{ OPTIONAL_SUFFIX }}</span>
      </label>
      <input
        :id="getFieldId(field.key)"
        type="text"
        autocomplete="off"
        :inputmode="field.isNumber ? 'numeric' : undefined"
        :maxlength="field.maxLength"
        :value="modelValue[field.key]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError(field.key))"
        :aria-describedby="getFieldError(field.key) ? `${getFieldId(field.key)}-error` : undefined"
        @input="updateField(field.key, $event.target.value)"
      />
      <p v-if="getFieldError(field.key)" :id="`${getFieldId(field.key)}-error`" class="mt-1 text-xs text-danger">
        {{ getFieldError(field.key) }}
      </p>
    </div>
  </div>
</template>
