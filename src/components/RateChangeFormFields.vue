<script setup>
import { APPROVED_BY_MAX_LENGTH, RATE_REASON_MAX_LENGTH } from '@/utils/rateChangeForm.js'

const FIELD_ID_PREFIX = 'rate-change-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  payBasisLabel: { type: String, default: 'Not set' },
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
    <p class="text-sm text-ink-muted">{{ `Pay basis: ${payBasisLabel}` }}</p>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('rate')" class="mb-1 block text-sm font-semibold text-ink">Rate</label>
        <input
          :id="getFieldId('rate')"
          type="text"
          autocomplete="off"
          inputmode="decimal"
          :value="modelValue.rate"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('rate'))"
          :aria-describedby="getDescribedBy('rate')"
          @input="updateField('rate', $event.target.value)"
        />
        <p v-if="getFieldError('rate')" :id="getErrorId('rate')" class="mt-1 text-xs text-danger">{{ getFieldError('rate') }}</p>
      </div>
      <div>
        <label :for="getFieldId('effective_date')" class="mb-1 block text-sm font-semibold text-ink">Effective date</label>
        <input
          :id="getFieldId('effective_date')"
          type="date"
          :value="modelValue.effective_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('effective_date'))"
          :aria-describedby="getDescribedBy('effective_date')"
          @input="updateField('effective_date', $event.target.value)"
        />
        <p v-if="getFieldError('effective_date')" :id="getErrorId('effective_date')" class="mt-1 text-xs text-danger">{{ getFieldError('effective_date') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('reason')" class="mb-1 block text-sm font-semibold text-ink">Reason</label>
      <textarea
        :id="getFieldId('reason')"
        rows="2"
        :maxlength="RATE_REASON_MAX_LENGTH"
        :value="modelValue.reason"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('reason'))"
        :aria-describedby="getDescribedBy('reason')"
        @input="updateField('reason', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('reason')" :id="getErrorId('reason')" class="mt-1 text-xs text-danger">{{ getFieldError('reason') }}</p>
    </div>

    <div>
      <label :for="getFieldId('approved_by')" class="mb-1 block text-sm font-semibold text-ink">Approved by <span class="font-normal text-ink-muted">(optional)</span></label>
      <input
        :id="getFieldId('approved_by')"
        type="text"
        autocomplete="off"
        :maxlength="APPROVED_BY_MAX_LENGTH"
        :value="modelValue.approved_by"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('approved_by'))"
        :aria-describedby="getDescribedBy('approved_by')"
        @input="updateField('approved_by', $event.target.value)"
      />
      <p v-if="getFieldError('approved_by')" :id="getErrorId('approved_by')" class="mt-1 text-xs text-danger">{{ getFieldError('approved_by') }}</p>
    </div>
  </div>
</template>
