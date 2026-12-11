<script setup>
import { computed } from 'vue'
import {
  PAY_FREQUENCY_OPTIONS,
  PAY_WEEKDAY_OPTIONS,
  SEMI_MONTHLY_FREQUENCY,
  WEEKLY_FREQUENCY,
  formatScheduleRule,
} from '@/utils/payPeriodDisplay.js'
import { FIRST_CUTOFF_DAY_MAX, FIRST_CUTOFF_DAY_MIN, PAY_SCHEDULE_NAME_MAX_LENGTH } from '@/utils/payScheduleForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'pay-schedule-'
const LOCK_HINT = 'Pay rules are locked once periods exist. Create a new schedule to change them.'
const CUTOFF_HINT = 'Second cut-off runs to month end, paid on the last day.'
const RULE_CAPTION_LABEL = 'Rule'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isRuleLocked: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const isSemiMonthly = computed(() => props.modelValue.frequency === SEMI_MONTHLY_FREQUENCY)
const isWeekly = computed(() => props.modelValue.frequency === WEEKLY_FREQUENCY)
const isRuleDisabled = computed(() => props.isDisabled || props.isRuleLocked)
const ruleCaption = computed(() =>
  formatScheduleRule({
    frequency: props.modelValue.frequency,
    first_cutoff_end_day: Number(props.modelValue.first_cutoff_end_day),
    pay_weekday: props.modelValue.pay_weekday,
  }),
)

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
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        autocomplete="off"
        :maxlength="PAY_SCHEDULE_NAME_MAX_LENGTH"
        :value="modelValue.name"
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

    <p v-if="isRuleLocked" class="rounded-md bg-warning-soft px-3 py-2 text-xs text-warning">{{ LOCK_HINT }}</p>

    <div>
      <label :for="getFieldId('frequency')" class="mb-1 block text-sm font-semibold text-ink">Frequency</label>
      <select
        :id="getFieldId('frequency')"
        :value="modelValue.frequency"
        :class="INPUT_CLASS"
        :disabled="isRuleDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'frequency'))"
        :aria-describedby="getDescribedBy('frequency')"
        @change="updateField('frequency', $event.target.value)"
      >
        <option v-for="option in PAY_FREQUENCY_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'frequency')" :id="getErrorId('frequency')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'frequency') }}
      </p>
    </div>

    <div v-if="isSemiMonthly">
      <label :for="getFieldId('first_cutoff_end_day')" class="mb-1 block text-sm font-semibold text-ink">First cut-off ends on day</label>
      <input
        :id="getFieldId('first_cutoff_end_day')"
        type="number"
        inputmode="numeric"
        :min="FIRST_CUTOFF_DAY_MIN"
        :max="FIRST_CUTOFF_DAY_MAX"
        :value="modelValue.first_cutoff_end_day"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isRuleDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'first_cutoff_end_day'))"
        :aria-describedby="getDescribedBy('first_cutoff_end_day')"
        @input="updateField('first_cutoff_end_day', $event.target.value)"
      />
      <p class="mt-1 text-xs text-ink-muted">{{ CUTOFF_HINT }}</p>
      <p
        v-if="getFirstFieldError(fieldErrors, 'first_cutoff_end_day')"
        :id="getErrorId('first_cutoff_end_day')"
        class="mt-1 text-xs text-danger"
      >
        {{ getFirstFieldError(fieldErrors, 'first_cutoff_end_day') }}
      </p>
    </div>

    <div v-if="isWeekly">
      <label :for="getFieldId('pay_weekday')" class="mb-1 block text-sm font-semibold text-ink">Pay weekday</label>
      <select
        :id="getFieldId('pay_weekday')"
        :value="modelValue.pay_weekday"
        :class="INPUT_CLASS"
        :disabled="isRuleDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'pay_weekday'))"
        :aria-describedby="getDescribedBy('pay_weekday')"
        @change="updateField('pay_weekday', $event.target.value)"
      >
        <option v-for="option in PAY_WEEKDAY_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'pay_weekday')" :id="getErrorId('pay_weekday')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'pay_weekday') }}
      </p>
    </div>

    <p class="text-xs text-ink-muted"><span class="font-semibold">{{ RULE_CAPTION_LABEL }}:</span> {{ ruleCaption }}</p>
  </div>
</template>
