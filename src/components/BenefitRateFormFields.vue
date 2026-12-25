<script setup>
import { getFirstFieldError } from '@/utils/sectionForm.js'

const MONTHLY_CAPTION = 'Monthly'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink tabular-nums focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const RATE_INPUTS = Object.freeze([
  { key: 'effective_from', label: 'Effective from', type: 'date', inputMode: undefined, caption: '' },
  { key: 'member_premium', label: 'Member premium', type: 'text', inputMode: 'decimal', caption: MONTHLY_CAPTION },
  { key: 'dependent_premium', label: 'Dependent premium', type: 'text', inputMode: 'decimal', caption: MONTHLY_CAPTION },
  { key: 'employer_share_percent', label: 'Employer share (%)', type: 'text', inputMode: 'decimal', caption: '' },
  { key: 'employee_share_percent', label: 'Employee share (%)', type: 'text', inputMode: 'decimal', caption: '' },
])

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  errorKeyPrefix: { type: String, default: '' },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldId(fieldKey) {
  return `${props.idPrefix}-${fieldKey.replaceAll('_', '-')}`
}

function getError(fieldKey) {
  return getFirstFieldError(props.fieldErrors, props.errorKeyPrefix + fieldKey)
}
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-2">
    <div v-for="rateInput in RATE_INPUTS" :key="rateInput.key" :class="{ 'sm:col-span-2': rateInput.type === 'date' }">
      <label :for="getFieldId(rateInput.key)" :class="LABEL_CLASS">{{ rateInput.label }}</label>
      <input
        :id="getFieldId(rateInput.key)"
        :type="rateInput.type"
        :inputmode="rateInput.inputMode"
        autocomplete="off"
        :value="modelValue[rateInput.key]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError(rateInput.key))"
        :aria-describedby="getError(rateInput.key) ? `${getFieldId(rateInput.key)}-error` : undefined"
        @input="updateField(rateInput.key, $event.target.value)"
      />
      <p v-if="rateInput.caption" class="mt-1 text-xs text-ink-muted">{{ rateInput.caption }}</p>
      <p v-if="getError(rateInput.key)" :id="`${getFieldId(rateInput.key)}-error`" class="mt-1 text-xs text-danger">
        {{ getError(rateInput.key) }}
      </p>
    </div>
  </div>
</template>
