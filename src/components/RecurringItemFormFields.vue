<script setup>
import { AMOUNT_BASIS_OPTIONS } from '@/utils/recurringItemDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'recurring-item-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isEndDateOnly: { type: Boolean, default: false },
  typeOptions: { type: Array, default: () => [] },
  cutOffOptions: { type: Array, default: () => [] },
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
      <label :for="getFieldId('pay_item_type_id')" class="mb-1 block text-sm font-semibold text-ink">Type</label>
      <select
        :id="getFieldId('pay_item_type_id')"
        :value="modelValue.pay_item_type_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled || isEndDateOnly"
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
          :disabled="isDisabled || isEndDateOnly"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amount'))"
          :aria-describedby="getDescribedBy('amount')"
          @input="updateField('amount', $event.target.value)"
        />
      </div>
      <p v-if="getFirstFieldError(fieldErrors, 'amount')" :id="getErrorId('amount')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'amount') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('amount_basis')" class="mb-1 block text-sm font-semibold text-ink">Amount basis</label>
      <select
        :id="getFieldId('amount_basis')"
        :value="modelValue.amount_basis"
        :class="INPUT_CLASS"
        :disabled="isDisabled || isEndDateOnly"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'amount_basis'))"
        :aria-describedby="getDescribedBy('amount_basis')"
        @change="updateField('amount_basis', $event.target.value)"
      >
        <option v-for="option in AMOUNT_BASIS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'amount_basis')" :id="getErrorId('amount_basis')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'amount_basis') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('cutoff')" class="mb-1 block text-sm font-semibold text-ink">Cut-off</label>
      <select
        :id="getFieldId('cutoff')"
        :value="modelValue.cutoff"
        :class="INPUT_CLASS"
        :disabled="isDisabled || isEndDateOnly"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'cutoff'))"
        :aria-describedby="getDescribedBy('cutoff')"
        @change="updateField('cutoff', $event.target.value)"
      >
        <option v-for="option in cutOffOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'cutoff')" :id="getErrorId('cutoff')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'cutoff') }}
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
        :disabled="isDisabled || isEndDateOnly"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'start_date'))"
        :aria-describedby="getDescribedBy('start_date')"
        @input="updateField('start_date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'start_date')" :id="getErrorId('start_date')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'start_date') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('end_date')" class="mb-1 block text-sm font-semibold text-ink">
        End date <span class="font-normal text-ink-muted">(optional)</span>
      </label>
      <input
        :id="getFieldId('end_date')"
        type="date"
        :value="modelValue.end_date"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'end_date'))"
        :aria-describedby="getDescribedBy('end_date')"
        @input="updateField('end_date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'end_date')" :id="getErrorId('end_date')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'end_date') }}
      </p>
    </div>
  </div>
</template>
