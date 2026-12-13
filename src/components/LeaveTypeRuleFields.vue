<script setup>
import { ACCRUAL_METHOD_OPTIONS } from '@/utils/leaveTypeDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'leave-type-'
const NO_ACCRUAL_METHOD = 'none'
const CARRY_OVER_HINT = 'HR runs year-end carry-over from Leave > Balances.'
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
    <fieldset class="space-y-3 rounded-md border border-line p-3">
      <legend class="px-1 text-sm font-semibold text-ink">Accrual</legend>
      <div>
        <label :for="getFieldId('accrual_method')" class="mb-1 block text-sm font-semibold text-ink">Method</label>
        <select
          :id="getFieldId('accrual_method')"
          :value="modelValue.accrual_method"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'accrual_method'))"
          :aria-describedby="getDescribedBy('accrual_method')"
          @change="updateField('accrual_method', $event.target.value)"
        >
          <option v-for="option in ACCRUAL_METHOD_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFirstFieldError(fieldErrors, 'accrual_method')" :id="getErrorId('accrual_method')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'accrual_method') }}
        </p>
      </div>
      <div v-if="modelValue.accrual_method !== NO_ACCRUAL_METHOD" class="grid gap-4 sm:grid-cols-2">
        <div>
          <label :for="getFieldId('accrual_days')" class="mb-1 block text-sm font-semibold text-ink">Days per accrual</label>
          <input
            :id="getFieldId('accrual_days')"
            type="text"
            inputmode="decimal"
            :value="modelValue.accrual_days"
            :class="INPUT_CLASS"
            class="tabular-nums"
            :disabled="isDisabled"
            :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'accrual_days'))"
            :aria-describedby="getDescribedBy('accrual_days')"
            @input="updateField('accrual_days', $event.target.value)"
          />
          <p v-if="getFirstFieldError(fieldErrors, 'accrual_days')" :id="getErrorId('accrual_days')" class="mt-1 text-xs text-danger">
            {{ getFirstFieldError(fieldErrors, 'accrual_days') }}
          </p>
        </div>
        <div>
          <label :for="getFieldId('accrual_cap_days')" class="mb-1 block text-sm font-semibold text-ink">Cap (days, optional)</label>
          <input
            :id="getFieldId('accrual_cap_days')"
            type="text"
            inputmode="decimal"
            :value="modelValue.accrual_cap_days"
            :class="INPUT_CLASS"
            class="tabular-nums"
            :disabled="isDisabled"
            :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'accrual_cap_days'))"
            :aria-describedby="getDescribedBy('accrual_cap_days')"
            @input="updateField('accrual_cap_days', $event.target.value)"
          />
          <p v-if="getFirstFieldError(fieldErrors, 'accrual_cap_days')" :id="getErrorId('accrual_cap_days')" class="mt-1 text-xs text-danger">
            {{ getFirstFieldError(fieldErrors, 'accrual_cap_days') }}
          </p>
        </div>
      </div>
    </fieldset>

    <fieldset class="space-y-3 rounded-md border border-line p-3">
      <legend class="px-1 text-sm font-semibold text-ink">Carry-over</legend>
      <label class="flex items-center gap-2 text-sm text-ink">
        <input
          :id="getFieldId('is_carry_over_allowed')"
          type="checkbox"
          :checked="modelValue.is_carry_over_allowed"
          :disabled="isDisabled"
          class="size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'is_carry_over_allowed'))"
          :aria-describedby="getDescribedBy('is_carry_over_allowed')"
          @change="updateField('is_carry_over_allowed', $event.target.checked)"
        />
        Unused days carry over to next year
      </label>
      <p v-if="getFirstFieldError(fieldErrors, 'is_carry_over_allowed')" :id="getErrorId('is_carry_over_allowed')" class="text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'is_carry_over_allowed') }}
      </p>
      <div v-if="modelValue.is_carry_over_allowed" class="grid gap-4 sm:grid-cols-2">
        <div>
          <label :for="getFieldId('carry_over_max_days')" class="mb-1 block text-sm font-semibold text-ink">Max days (blank = all)</label>
          <input
            :id="getFieldId('carry_over_max_days')"
            type="text"
            inputmode="decimal"
            :value="modelValue.carry_over_max_days"
            :class="INPUT_CLASS"
            class="tabular-nums"
            :disabled="isDisabled"
            :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'carry_over_max_days'))"
            :aria-describedby="getDescribedBy('carry_over_max_days')"
            @input="updateField('carry_over_max_days', $event.target.value)"
          />
          <p v-if="getFirstFieldError(fieldErrors, 'carry_over_max_days')" :id="getErrorId('carry_over_max_days')" class="mt-1 text-xs text-danger">
            {{ getFirstFieldError(fieldErrors, 'carry_over_max_days') }}
          </p>
        </div>
        <div>
          <label :for="getFieldId('carry_over_expiry_months')" class="mb-1 block text-sm font-semibold text-ink">Expires after (months)</label>
          <input
            :id="getFieldId('carry_over_expiry_months')"
            type="text"
            inputmode="numeric"
            :value="modelValue.carry_over_expiry_months"
            :class="INPUT_CLASS"
            class="tabular-nums"
            :disabled="isDisabled"
            :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'carry_over_expiry_months'))"
            :aria-describedby="getDescribedBy('carry_over_expiry_months')"
            @input="updateField('carry_over_expiry_months', $event.target.value)"
          />
          <p v-if="getFirstFieldError(fieldErrors, 'carry_over_expiry_months')" :id="getErrorId('carry_over_expiry_months')" class="mt-1 text-xs text-danger">
            {{ getFirstFieldError(fieldErrors, 'carry_over_expiry_months') }}
          </p>
        </div>
      </div>
      <p class="text-xs text-ink-muted">{{ CARRY_OVER_HINT }}</p>
    </fieldset>
  </div>
</template>
