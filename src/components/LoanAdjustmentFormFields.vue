<script setup>
import { formatPeso } from '@/utils/moneyDisplay.js'
import { ADJUSTMENT_REASON_MAX_LENGTH } from '@/utils/employeeLoanForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'loan-adjustment-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  balanceText: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey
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
      <label :for="getFieldId('amount')" class="mb-1 block text-sm font-semibold text-ink">Amount</label>
      <div class="flex items-center gap-2">
        <span class="text-sm text-ink-muted" aria-hidden="true">₱</span>
        <input
          :id="getFieldId('amount')"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :value="modelValue.amount"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amount'))"
          :aria-describedby="getDescribedBy('amount')"
          @input="updateField('amount', $event.target.value)"
        />
      </div>
      <p class="mt-1 text-xs tabular-nums text-ink-muted">Balance {{ formatPeso(balanceText) }}</p>
      <p v-if="getFirstFieldError(fieldErrors, 'amount')" :id="getErrorId('amount')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'amount') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('reason')" class="mb-1 block text-sm font-semibold text-ink">Reason</label>
      <textarea
        :id="getFieldId('reason')"
        rows="3"
        :maxlength="ADJUSTMENT_REASON_MAX_LENGTH"
        :value="modelValue.reason"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'reason'))"
        :aria-describedby="getDescribedBy('reason')"
        @input="updateField('reason', $event.target.value)"
      ></textarea>
      <p v-if="getFirstFieldError(fieldErrors, 'reason')" :id="getErrorId('reason')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'reason') }}
      </p>
    </div>
  </div>
</template>
