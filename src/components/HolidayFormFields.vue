<script setup>
import { HOLIDAY_TYPE_OPTIONS } from '@/utils/holidayDisplay.js'
import { HOLIDAY_DATE_MAX, HOLIDAY_DATE_MIN, HOLIDAY_NAME_MAX_LENGTH } from '@/utils/holidayForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'holiday-'
const PAY_HINT = 'Regular and special non-working holidays move open pay dates that fall on them.'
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
  return FIELD_ID_PREFIX + fieldKey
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
      <label :for="getFieldId('date')" class="mb-1 block text-sm font-semibold text-ink">Date</label>
      <input
        :id="getFieldId('date')"
        type="date"
        :min="HOLIDAY_DATE_MIN"
        :max="HOLIDAY_DATE_MAX"
        :value="modelValue.date"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'date'))"
        :aria-describedby="getDescribedBy('date')"
        @input="updateField('date', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'date')" :id="getErrorId('date')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'date') }}
      </p>
    </div>
    <div>
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        :maxlength="HOLIDAY_NAME_MAX_LENGTH"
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
    <div>
      <label :for="getFieldId('type')" class="mb-1 block text-sm font-semibold text-ink">Type</label>
      <select
        :id="getFieldId('type')"
        :value="modelValue.type"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'type'))"
        :aria-describedby="getDescribedBy('type')"
        @change="updateField('type', $event.target.value)"
      >
        <option v-for="option in HOLIDAY_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'type')" :id="getErrorId('type')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'type') }}
      </p>
      <p class="mt-1 text-xs text-ink-muted">{{ PAY_HINT }}</p>
    </div>
  </div>
</template>
