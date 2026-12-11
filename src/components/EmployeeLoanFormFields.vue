<script setup>
import { computed } from 'vue'
import { buildLoanTermsPreview } from '@/utils/loanAmortizationDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'employee-loan-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  typeOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const termsPreview = computed(() => buildLoanTermsPreview(props.modelValue.principal, props.modelValue.amortization))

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
      <label :for="getFieldId('pay_item_type_id')" class="mb-1 block text-sm font-semibold text-ink">Loan type</label>
      <select
        :id="getFieldId('pay_item_type_id')"
        :value="modelValue.pay_item_type_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'pay_item_type_id'))"
        :aria-describedby="getDescribedBy('pay_item_type_id')"
        @change="updateField('pay_item_type_id', $event.target.value)"
      >
        <option value="">Choose a type</option>
        <option v-for="option in typeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'pay_item_type_id')" :id="getErrorId('pay_item_type_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'pay_item_type_id') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('principal')" class="mb-1 block text-sm font-semibold text-ink">Principal</label>
      <div class="flex items-center gap-2">
        <span class="text-sm text-ink-muted" aria-hidden="true">₱</span>
        <input
          :id="getFieldId('principal')"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :value="modelValue.principal"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'principal'))"
          :aria-describedby="getDescribedBy('principal')"
          @input="updateField('principal', $event.target.value)"
        />
      </div>
      <p v-if="getFirstFieldError(fieldErrors, 'principal')" :id="getErrorId('principal')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'principal') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('amortization')" class="mb-1 block text-sm font-semibold text-ink">Amortization per pay period</label>
      <div class="flex items-center gap-2">
        <span class="text-sm text-ink-muted" aria-hidden="true">₱</span>
        <input
          :id="getFieldId('amortization')"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :value="modelValue.amortization"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amortization'))"
          :aria-describedby="getDescribedBy('amortization')"
          @input="updateField('amortization', $event.target.value)"
        />
      </div>
      <p v-if="termsPreview" class="mt-1 text-xs tabular-nums text-ink-muted">
        {{ termsPreview.paymentCount }} {{ termsPreview.paymentCount === 1 ? 'payment' : 'payments' }}; last payment {{ termsPreview.finalAmountText }}
      </p>
      <p v-if="getFirstFieldError(fieldErrors, 'amortization')" :id="getErrorId('amortization')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'amortization') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('start_date')" class="mb-1 block text-sm font-semibold text-ink">Start date</label>
      <input
        :id="getFieldId('start_date')"
        type="date"
        :value="modelValue.start_date"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'start_date'))"
        :aria-describedby="getDescribedBy('start_date')"
        @input="updateField('start_date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'start_date')" :id="getErrorId('start_date')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'start_date') }}
      </p>
    </div>
  </div>
</template>
