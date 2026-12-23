<script setup>
import { getFirstFieldError } from '@/utils/sectionForm.js'
import { CEILING_KEY_OPTIONS } from '@/utils/thirteenthMonthDisplay.js'

const FIELD_ID_PREFIX = 'tax-exemption-ceiling-'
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
      <label :for="getFieldId('key')" class="mb-1 block text-sm font-semibold text-ink">Exemption</label>
      <select
        :id="getFieldId('key')"
        :value="modelValue.key"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'key'))"
        :aria-describedby="getDescribedBy('key')"
        @change="updateField('key', $event.target.value)"
      >
        <option v-for="option in CEILING_KEY_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'key')" :id="getErrorId('key')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'key') }}</p>
    </div>
    <div>
      <label :for="getFieldId('amount')" class="mb-1 block text-sm font-semibold text-ink">Ceiling amount</label>
      <input
        :id="getFieldId('amount')"
        type="text"
        inputmode="decimal"
        :value="modelValue.amount"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amount'))"
        :aria-describedby="getDescribedBy('amount')"
        @input="updateField('amount', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'amount')" :id="getErrorId('amount')" class="mt-1 text-xs text-danger">{{ getFirstFieldError(fieldErrors, 'amount') }}</p>
    </div>
    <div>
      <label :for="getFieldId('effective_from')" class="mb-1 block text-sm font-semibold text-ink">Effective from</label>
      <input
        :id="getFieldId('effective_from')"
        type="date"
        :value="modelValue.effective_from"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'effective_from'))"
        :aria-describedby="getDescribedBy('effective_from')"
        @input="updateField('effective_from', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'effective_from')" :id="getErrorId('effective_from')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'effective_from') }}
      </p>
    </div>
  </div>
</template>
