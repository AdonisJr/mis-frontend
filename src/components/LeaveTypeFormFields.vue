<script setup>
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { EMPLOYMENT_TYPE_OPTIONS, SEX_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { LEAVE_TYPE_CODE_MAX_LENGTH, LEAVE_TYPE_NAME_MAX_LENGTH } from '@/utils/leaveTypeForm.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'leave-type-'
const ANY_SEX_LABEL = 'Any'
const LIMIT_HINT = 'Leave blank for balance-based leave.'
const FLAG_FIELDS = Object.freeze([
  { key: 'is_half_day_allowed', label: 'Half days allowed' },
  { key: 'requires_confirmation', label: 'HR confirms eligibility per request' },
  { key: 'is_cash_convertible', label: 'Convertible to cash at separation' },
])
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const CHECKBOX_CLASS =
  'size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isCodeLocked: { type: Boolean, default: false },
  isKindLocked: { type: Boolean, default: false },
  record: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function toggleEmploymentType(typeValue, isChecked) {
  const otherTypes = props.modelValue.eligible_employment_types.filter((chosenType) => chosenType !== typeValue)
  updateField('eligible_employment_types', isChecked ? [...otherTypes, typeValue] : otherTypes)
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

function formatAccrualFooter(leaveType) {
  const startsOn = leaveType.accrual_starts_on ? formatDisplayDate(leaveType.accrual_starts_on) : NO_VALUE_LABEL
  const processedThrough = leaveType.accrued_through ? formatDisplayDate(leaveType.accrued_through) : NO_VALUE_LABEL
  return `Accrual counts from ${startsOn} · processed through ${processedThrough}`
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('code')" class="mb-1 block text-sm font-semibold text-ink">Code</label>
        <input
          :id="getFieldId('code')"
          type="text"
          :value="modelValue.code"
          :maxlength="LEAVE_TYPE_CODE_MAX_LENGTH"
          :class="INPUT_CLASS"
          class="font-mono uppercase"
          :disabled="isDisabled || isCodeLocked"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'code'))"
          :aria-describedby="getDescribedBy('code')"
          @input="updateField('code', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'code')" :id="getErrorId('code')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'code') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
        <input
          :id="getFieldId('name')"
          type="text"
          :value="modelValue.name"
          :maxlength="LEAVE_TYPE_NAME_MAX_LENGTH"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'name'))"
          :aria-describedby="getDescribedBy('name')"
          @input="updateField('name', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'name')" :id="getErrorId('name')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'name') }}
        </p>
      </div>
    </div>

    <fieldset class="space-y-2">
      <legend class="mb-1 text-sm font-semibold text-ink">Rules</legend>
      <label class="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          :checked="modelValue.is_paid"
          :disabled="isDisabled || isKindLocked"
          :class="CHECKBOX_CLASS"
          @change="updateField('is_paid', $event.target.checked)"
        />
        Paid leave
      </label>
      <label v-for="flagField in FLAG_FIELDS" :key="flagField.key" class="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          :checked="modelValue[flagField.key]"
          :disabled="isDisabled"
          :class="CHECKBOX_CLASS"
          @change="updateField(flagField.key, $event.target.checked)"
        />
        {{ flagField.label }}
      </label>
    </fieldset>

    <div>
      <label :for="getFieldId('max_days_per_request')" class="mb-1 block text-sm font-semibold text-ink">Max days per request</label>
      <input
        :id="getFieldId('max_days_per_request')"
        type="text"
        inputmode="decimal"
        :value="modelValue.max_days_per_request"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'max_days_per_request'))"
        :aria-describedby="getDescribedBy('max_days_per_request')"
        @input="updateField('max_days_per_request', $event.target.value)"
      />
      <p class="mt-1 text-xs text-ink-muted">{{ LIMIT_HINT }}</p>
      <p v-if="getFirstFieldError(fieldErrors, 'max_days_per_request')" :id="getErrorId('max_days_per_request')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'max_days_per_request') }}
      </p>
    </div>

    <fieldset class="space-y-3 rounded-md border border-line p-3">
      <legend class="px-1 text-sm font-semibold text-ink">Eligibility</legend>
      <div>
        <label :for="getFieldId('eligible_sex')" class="mb-1 block text-sm font-semibold text-ink">Sex</label>
        <select
          :id="getFieldId('eligible_sex')"
          :value="modelValue.eligible_sex"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          @change="updateField('eligible_sex', $event.target.value)"
        >
          <option value="">{{ ANY_SEX_LABEL }}</option>
          <option v-for="option in SEX_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <div class="space-y-2">
        <span class="block text-sm font-semibold text-ink">Employment types</span>
        <label v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" class="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            :checked="modelValue.eligible_employment_types.includes(option.value)"
            :disabled="isDisabled"
            :class="CHECKBOX_CLASS"
            @change="toggleEmploymentType(option.value, $event.target.checked)"
          />
          {{ option.label }}
        </label>
      </div>
      <div>
        <label :for="getFieldId('min_service_months')" class="mb-1 block text-sm font-semibold text-ink">Minimum months of service</label>
        <input
          :id="getFieldId('min_service_months')"
          type="text"
          inputmode="numeric"
          :value="modelValue.min_service_months"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'min_service_months'))"
          :aria-describedby="getDescribedBy('min_service_months')"
          @input="updateField('min_service_months', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'min_service_months')" :id="getErrorId('min_service_months')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'min_service_months') }}
        </p>
      </div>
    </fieldset>

    <p v-if="record" class="text-xs tabular-nums text-ink-muted">{{ formatAccrualFooter(record) }}</p>
  </div>
</template>
