<script setup>
import { RUN_PURPOSE_THIRTEENTH_MONTH } from '@/utils/payrollRunDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'year-end-run-'
const PERCENT_HINT = 'Leave blank to pay the full remaining amount.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  purpose: { type: String, required: true },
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
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('pay_date')" class="mb-1 block text-sm font-semibold text-ink">Pay date</label>
      <input
        :id="getFieldId('pay_date')"
        type="date"
        :value="modelValue.pay_date"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'pay_date'))"
        :aria-describedby="getDescribedBy('pay_date')"
        @input="updateField('pay_date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'pay_date')" :id="getErrorId('pay_date')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'pay_date') }}</p>
    </div>
    <div v-if="purpose === RUN_PURPOSE_THIRTEENTH_MONTH">
      <label :for="getFieldId('percent')" class="mb-1 block text-sm font-semibold text-ink">Percent (optional)</label>
      <input
        :id="getFieldId('percent')"
        type="text"
        inputmode="numeric"
        :value="modelValue.percent"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'percent'))"
        :aria-describedby="getDescribedBy('percent') ?? `${getFieldId('percent')}-hint`"
        @input="updateField('percent', $event.target.value)"
      />
      <p :id="`${getFieldId('percent')}-hint`" class="mt-1 text-xs text-ink-muted">{{ PERCENT_HINT }}</p>
      <p v-if="getFirstFieldError(fieldErrors, 'percent')" :id="getErrorId('percent')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'percent') }}</p>
    </div>
    <slot name="employees" />
  </div>
</template>
