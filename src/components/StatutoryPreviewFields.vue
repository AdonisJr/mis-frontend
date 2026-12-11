<script setup>
import { useId } from 'vue'
import { PESO_SIGN } from '@/utils/moneyDisplay.js'
import { PREVIEW_FREQUENCY_OPTIONS } from '@/utils/statutoryTableDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const SALARY_MAX_LENGTH = 16
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const idPrefix = useId()

function changeField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldId(fieldKey) {
  return `${idPrefix}-${fieldKey}`
}

function getErrorId(fieldKey) {
  return `${idPrefix}-${fieldKey}-error`
}

function getDescribedBy(fieldKey) {
  return getFirstFieldError(props.fieldErrors, fieldKey) ? getErrorId(fieldKey) : undefined
}
</script>

<template>
  <div class="grid gap-4 sm:grid-cols-3">
    <div>
      <label :for="getFieldId('monthly_basic_salary')" class="mb-1 block text-sm font-semibold text-ink">Monthly basic salary</label>
      <div class="flex items-center gap-1">
        <span class="text-ink-muted" aria-hidden="true">{{ PESO_SIGN }}</span>
        <input
          :id="getFieldId('monthly_basic_salary')"
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :maxlength="SALARY_MAX_LENGTH"
          :value="modelValue.monthly_basic_salary"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'monthly_basic_salary'))"
          :aria-describedby="getDescribedBy('monthly_basic_salary')"
          @input="changeField('monthly_basic_salary', $event.target.value)"
        />
      </div>
      <p
        v-if="getFirstFieldError(fieldErrors, 'monthly_basic_salary')"
        :id="getErrorId('monthly_basic_salary')"
        class="mt-1 text-xs text-danger"
      >
        {{ getFirstFieldError(fieldErrors, 'monthly_basic_salary') }}
      </p>
    </div>
    <div>
      <label :for="getFieldId('pay_date')" class="mb-1 block text-sm font-semibold text-ink">Pay date</label>
      <input
        :id="getFieldId('pay_date')"
        type="date"
        :value="modelValue.pay_date"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'pay_date'))"
        :aria-describedby="getDescribedBy('pay_date')"
        @input="changeField('pay_date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'pay_date')" :id="getErrorId('pay_date')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'pay_date') }}
      </p>
    </div>
    <div>
      <label :for="getFieldId('frequency')" class="mb-1 block text-sm font-semibold text-ink">Pay frequency</label>
      <select
        :id="getFieldId('frequency')"
        :value="modelValue.frequency"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'frequency'))"
        :aria-describedby="getDescribedBy('frequency')"
        @change="changeField('frequency', $event.target.value)"
      >
        <option v-for="frequencyOption in PREVIEW_FREQUENCY_OPTIONS" :key="frequencyOption.value" :value="frequencyOption.value">
          {{ frequencyOption.label }}
        </option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'frequency')" :id="getErrorId('frequency')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'frequency') }}
      </p>
    </div>
  </div>
</template>
