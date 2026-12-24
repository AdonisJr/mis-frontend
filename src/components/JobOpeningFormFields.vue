<script setup>
import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { OPENING_TEXT_MAX_LENGTH } from '@/utils/jobOpeningForm.js'

const FIELD_ID_PREFIX = 'job-opening-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  positionOptions: { type: Array, default: () => [] },
  departmentOptions: { type: Array, default: () => [] },
  isDisabled: { type: Boolean, default: false },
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
    <div>
      <label :for="getFieldId('position_id')" :class="LABEL_CLASS">Position</label>
      <select
        :id="getFieldId('position_id')"
        :value="modelValue.position_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('position_id'))"
        :aria-describedby="getDescribedBy('position_id')"
        @change="updateField('position_id', $event.target.value)"
      >
        <option value="">Choose…</option>
        <option v-for="option in positionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFieldError('position_id')" :id="getErrorId('position_id')" :class="ERROR_CLASS">{{ getFieldError('position_id') }}</p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('department_id')" :class="LABEL_CLASS">Department <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('department_id')"
          :value="modelValue.department_id"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('department_id'))"
          :aria-describedby="getDescribedBy('department_id')"
          @change="updateField('department_id', $event.target.value)"
        >
          <option value="">None</option>
          <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('department_id')" :id="getErrorId('department_id')" :class="ERROR_CLASS">{{ getFieldError('department_id') }}</p>
      </div>
      <div>
        <label :for="getFieldId('employment_type')" :class="LABEL_CLASS">Employment type</label>
        <select
          :id="getFieldId('employment_type')"
          :value="modelValue.employment_type"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('employment_type'))"
          :aria-describedby="getDescribedBy('employment_type')"
          @change="updateField('employment_type', $event.target.value)"
        >
          <option value="">Choose…</option>
          <option v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('employment_type')" :id="getErrorId('employment_type')" :class="ERROR_CLASS">{{ getFieldError('employment_type') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('slots')" :class="LABEL_CLASS">Slots</label>
        <input
          :id="getFieldId('slots')"
          type="text"
          inputmode="numeric"
          :value="modelValue.slots"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('slots'))"
          :aria-describedby="getDescribedBy('slots')"
          @input="updateField('slots', $event.target.value)"
        />
        <p v-if="getFieldError('slots')" :id="getErrorId('slots')" :class="ERROR_CLASS">{{ getFieldError('slots') }}</p>
      </div>
      <div class="flex items-end">
        <label class="flex items-center gap-2 text-sm font-semibold text-ink">
          <input
            type="checkbox"
            :checked="modelValue.requires_demo_teaching"
            :disabled="isDisabled"
            class="size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
            @change="updateField('requires_demo_teaching', $event.target.checked)"
          />
          Requires demo teaching
        </label>
      </div>
    </div>

    <div>
      <label :for="getFieldId('description')" :class="LABEL_CLASS">Description <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('description')"
        rows="3"
        :maxlength="OPENING_TEXT_MAX_LENGTH"
        :value="modelValue.description"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('description'))"
        :aria-describedby="getDescribedBy('description')"
        @input="updateField('description', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('description')" :id="getErrorId('description')" :class="ERROR_CLASS">{{ getFieldError('description') }}</p>
    </div>

    <div>
      <label :for="getFieldId('qualifications')" :class="LABEL_CLASS">Qualifications <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('qualifications')"
        rows="3"
        :maxlength="OPENING_TEXT_MAX_LENGTH"
        :value="modelValue.qualifications"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('qualifications'))"
        :aria-describedby="getDescribedBy('qualifications')"
        @input="updateField('qualifications', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('qualifications')" :id="getErrorId('qualifications')" :class="ERROR_CLASS">{{ getFieldError('qualifications') }}</p>
    </div>
  </div>
</template>
