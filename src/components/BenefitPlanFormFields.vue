<script setup>
import { BENEFIT_PLAN_TYPE_OPTIONS } from '@/utils/benefitPlanDisplay.js'
import { findGroupError, toggleEmploymentType } from '@/utils/benefitPlanForm.js'
import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const COVERAGE_PLACEHOLDER = 'e.g. January–December'
const TYPES_KEY = 'eligible_employment_types'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function toggleType(employmentType) {
  emit('update:modelValue', toggleEmploymentType(props.modelValue, employmentType))
}

function getFieldId(fieldKey) {
  return `${props.idPrefix}-${fieldKey.replaceAll('_', '-')}`
}

function getError(fieldKey) {
  return getFirstFieldError(props.fieldErrors, fieldKey)
}

function getDescribedBy(fieldKey) {
  return getError(fieldKey) ? `${getFieldId(fieldKey)}-error` : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('type')" :class="LABEL_CLASS">Type</label>
      <select
        :id="getFieldId('type')"
        :value="modelValue.type"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('type'))"
        :aria-describedby="getDescribedBy('type')"
        @change="updateField('type', $event.target.value)"
      >
        <option v-for="option in BENEFIT_PLAN_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getError('type')" :id="`${getFieldId('type')}-error`" class="mt-1 text-xs text-danger">{{ getError('type') }}</p>
    </div>

    <div>
      <label :for="getFieldId('provider')" :class="LABEL_CLASS">Provider</label>
      <input
        :id="getFieldId('provider')"
        type="text"
        autocomplete="off"
        :value="modelValue.provider"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('provider'))"
        :aria-describedby="getDescribedBy('provider')"
        @input="updateField('provider', $event.target.value)"
      />
      <p v-if="getError('provider')" :id="`${getFieldId('provider')}-error`" class="mt-1 text-xs text-danger">{{ getError('provider') }}</p>
    </div>

    <div>
      <label :for="getFieldId('name')" :class="LABEL_CLASS">Plan name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        autocomplete="off"
        :value="modelValue.name"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('name'))"
        :aria-describedby="getDescribedBy('name')"
        @input="updateField('name', $event.target.value)"
      />
      <p v-if="getError('name')" :id="`${getFieldId('name')}-error`" class="mt-1 text-xs text-danger">{{ getError('name') }}</p>
    </div>

    <div>
      <label :for="getFieldId('coverage_period')" :class="LABEL_CLASS">
        Coverage period <span class="font-normal text-ink-muted">(optional)</span>
      </label>
      <input
        :id="getFieldId('coverage_period')"
        type="text"
        autocomplete="off"
        :placeholder="COVERAGE_PLACEHOLDER"
        :value="modelValue.coverage_period"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('coverage_period'))"
        :aria-describedby="getDescribedBy('coverage_period')"
        @input="updateField('coverage_period', $event.target.value)"
      />
      <p v-if="getError('coverage_period')" :id="`${getFieldId('coverage_period')}-error`" class="mt-1 text-xs text-danger">
        {{ getError('coverage_period') }}
      </p>
    </div>

    <fieldset :disabled="isDisabled">
      <legend :class="LABEL_CLASS">Eligible employment types</legend>
      <div class="flex flex-wrap gap-x-4 gap-y-2">
        <label v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" class="inline-flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            class="rounded-md border border-line accent-accent focus-visible:ring-2 ring-focus ring-offset-1"
            :checked="modelValue.eligible_employment_types.includes(option.value)"
            @change="toggleType(option.value)"
          />
          {{ option.label }}
        </label>
      </div>
      <p v-if="findGroupError(fieldErrors, TYPES_KEY)" class="mt-1 text-xs text-danger">{{ findGroupError(fieldErrors, TYPES_KEY) }}</p>
    </fieldset>

    <div>
      <label :for="getFieldId('min_service_months')" :class="LABEL_CLASS">Months of service needed</label>
      <input
        :id="getFieldId('min_service_months')"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        :value="modelValue.min_service_months"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('min_service_months'))"
        :aria-describedby="getDescribedBy('min_service_months')"
        @input="updateField('min_service_months', $event.target.value)"
      />
      <p v-if="getError('min_service_months')" :id="`${getFieldId('min_service_months')}-error`" class="mt-1 text-xs text-danger">
        {{ getError('min_service_months') }}
      </p>
    </div>
  </div>
</template>
