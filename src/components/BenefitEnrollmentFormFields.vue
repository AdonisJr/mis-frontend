<script setup>
import { MEMBER_NO_MAX_LENGTH } from '@/utils/benefitEnrollmentForm.js'
import { findGroupError } from '@/utils/benefitPlanForm.js'
import { formatDependentName, getRelationshipLabel } from '@/utils/dependentDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const NO_DEPENDENTS_TEXT = 'No dependents on file.'
const DEPENDENTS_KEY = 'dependent_ids'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  planOptions: { type: Array, default: () => [] },
  dependents: { type: Array, default: () => [] },
  fieldErrors: { type: Object, default: () => ({}) },
  idPrefix: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'toggle-dependent'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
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
      <label :for="getFieldId('benefit_plan_id')" :class="LABEL_CLASS">Plan</label>
      <select
        :id="getFieldId('benefit_plan_id')"
        :value="modelValue.benefit_plan_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('benefit_plan_id'))"
        :aria-describedby="getDescribedBy('benefit_plan_id')"
        @change="updateField('benefit_plan_id', $event.target.value)"
      >
        <option value="">Choose a plan</option>
        <option v-for="option in planOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getError('benefit_plan_id')" :id="`${getFieldId('benefit_plan_id')}-error`" class="mt-1 text-xs text-danger">
        {{ getError('benefit_plan_id') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('effective_date')" :class="LABEL_CLASS">Effective date</label>
      <input
        :id="getFieldId('effective_date')"
        type="date"
        :value="modelValue.effective_date"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('effective_date'))"
        :aria-describedby="getDescribedBy('effective_date')"
        @input="updateField('effective_date', $event.target.value)"
      />
      <p v-if="getError('effective_date')" :id="`${getFieldId('effective_date')}-error`" class="mt-1 text-xs text-danger">
        {{ getError('effective_date') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('member_no')" :class="LABEL_CLASS">
        Member no. <span class="font-normal text-ink-muted">(optional)</span>
      </label>
      <input
        :id="getFieldId('member_no')"
        type="text"
        autocomplete="off"
        :maxlength="MEMBER_NO_MAX_LENGTH"
        :value="modelValue.member_no"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('member_no'))"
        :aria-describedby="getDescribedBy('member_no')"
        @input="updateField('member_no', $event.target.value)"
      />
      <p v-if="getError('member_no')" :id="`${getFieldId('member_no')}-error`" class="mt-1 text-xs text-danger">
        {{ getError('member_no') }}
      </p>
    </div>

    <fieldset :disabled="isDisabled">
      <legend :class="LABEL_CLASS">Covered dependents</legend>
      <p v-if="dependents.length === 0" class="text-sm text-ink-muted">{{ NO_DEPENDENTS_TEXT }}</p>
      <label v-for="dependent in dependents" :key="dependent.id" class="flex items-center gap-2 py-1 text-sm text-ink">
        <input
          type="checkbox"
          class="accent-accent focus-visible:ring-2 ring-focus ring-offset-1"
          :checked="modelValue.dependent_ids.includes(dependent.id)"
          @change="emit('toggle-dependent', dependent.id)"
        />
        {{ formatDependentName(dependent) }}
        <span class="text-ink-muted">({{ getRelationshipLabel(dependent.relationship) }})</span>
      </label>
      <p v-if="findGroupError(fieldErrors, DEPENDENTS_KEY)" class="mt-1 text-xs text-danger">
        {{ findGroupError(fieldErrors, DEPENDENTS_KEY) }}
      </p>
    </fieldset>
  </div>
</template>
