<script setup>
import { SEPARATION_REASON_MAX_LENGTH } from '@/utils/employeeSeparationForm.js'

const FIELD_ID_PREFIX = 'employee-separation-'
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
      <label :for="getFieldId('separation_date')" class="mb-1 block text-sm font-semibold text-ink">Separation date</label>
      <input
        :id="getFieldId('separation_date')"
        type="date"
        :value="modelValue.separation_date"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('separation_date'))"
        :aria-describedby="getDescribedBy('separation_date')"
        @input="updateField('separation_date', $event.target.value)"
      />
      <p v-if="getFieldError('separation_date')" :id="getErrorId('separation_date')" class="mt-1 text-xs text-danger">{{ getFieldError('separation_date') }}</p>
    </div>

    <div>
      <label :for="getFieldId('separation_reason')" class="mb-1 block text-sm font-semibold text-ink">Reason</label>
      <textarea
        :id="getFieldId('separation_reason')"
        rows="2"
        :maxlength="SEPARATION_REASON_MAX_LENGTH"
        :value="modelValue.separation_reason"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('separation_reason'))"
        :aria-describedby="getDescribedBy('separation_reason')"
        @input="updateField('separation_reason', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('separation_reason')" :id="getErrorId('separation_reason')" class="mt-1 text-xs text-danger">{{ getFieldError('separation_reason') }}</p>
    </div>
  </div>
</template>
