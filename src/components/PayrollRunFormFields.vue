<script setup>
import { PAYROLL_RUN_TYPE_OPTIONS, RUN_TYPE_OFF_CYCLE, RUN_TYPE_REGULAR } from '@/utils/payrollRunDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'payroll-run-'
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
      <label :for="getFieldId('type')" class="mb-1 block text-sm font-semibold text-ink">Run type</label>
      <select
        :id="getFieldId('type')"
        :value="modelValue.type"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'type'))"
        :aria-describedby="getDescribedBy('type')"
        @change="updateField('type', $event.target.value)"
      >
        <option v-for="option in PAYROLL_RUN_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'type')" :id="getErrorId('type')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'type') }}
      </p>
    </div>

    <div v-if="modelValue.type === RUN_TYPE_REGULAR">
      <slot name="period" />
      <p v-if="getFirstFieldError(fieldErrors, 'pay_period_id')" :id="getErrorId('pay_period_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'pay_period_id') }}
      </p>
    </div>

    <template v-if="modelValue.type === RUN_TYPE_OFF_CYCLE">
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
        <p v-if="getFirstFieldError(fieldErrors, 'pay_date')" :id="getErrorId('pay_date')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'pay_date') }}
        </p>
      </div>
      <slot name="employees" />
    </template>
  </div>
</template>
