<script setup>
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'work-schedule-assignment-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  scheduleOptions: { type: Array, default: () => [] },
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
      <label :for="getFieldId('work_schedule_id')" class="mb-1 block text-sm font-semibold text-ink">Work schedule</label>
      <select
        :id="getFieldId('work_schedule_id')"
        :value="modelValue.work_schedule_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'work_schedule_id'))"
        :aria-describedby="getDescribedBy('work_schedule_id')"
        @change="updateField('work_schedule_id', $event.target.value)"
      >
        <option value="">Choose a schedule</option>
        <option v-for="option in scheduleOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFirstFieldError(fieldErrors, 'work_schedule_id')" :id="getErrorId('work_schedule_id')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'work_schedule_id') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('effective_from')" class="mb-1 block text-sm font-semibold text-ink">Effective from</label>
      <input
        :id="getFieldId('effective_from')"
        type="date"
        :value="modelValue.effective_from"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'effective_from'))"
        :aria-describedby="getDescribedBy('effective_from')"
        @input="updateField('effective_from', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'effective_from')" :id="getErrorId('effective_from')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'effective_from') }}
      </p>
    </div>
  </div>
</template>
