<script setup>
import { useId } from 'vue'
import { SOURCE_CIRCULAR_MAX_LENGTH } from '@/utils/statutoryTableForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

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
  <div class="grid gap-4 sm:grid-cols-2">
    <div>
      <label :for="getFieldId('effective_from')" class="mb-1 block text-sm font-semibold text-ink">Effective from</label>
      <input
        :id="getFieldId('effective_from')"
        type="date"
        :value="modelValue.effective_from"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'effective_from'))"
        :aria-describedby="getDescribedBy('effective_from')"
        @input="changeField('effective_from', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'effective_from')" :id="getErrorId('effective_from')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'effective_from') }}
      </p>
    </div>
    <div>
      <label :for="getFieldId('effective_to')" class="mb-1 block text-sm font-semibold text-ink">Effective to (optional)</label>
      <input
        :id="getFieldId('effective_to')"
        type="date"
        :value="modelValue.effective_to"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'effective_to'))"
        :aria-describedby="getDescribedBy('effective_to')"
        @input="changeField('effective_to', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'effective_to')" :id="getErrorId('effective_to')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'effective_to') }}
      </p>
    </div>
    <div class="sm:col-span-2">
      <label :for="getFieldId('source_circular')" class="mb-1 block text-sm font-semibold text-ink">Source circular</label>
      <input
        :id="getFieldId('source_circular')"
        type="text"
        autocomplete="off"
        :maxlength="SOURCE_CIRCULAR_MAX_LENGTH"
        :value="modelValue.source_circular"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'source_circular'))"
        :aria-describedby="getDescribedBy('source_circular')"
        @input="changeField('source_circular', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'source_circular')" :id="getErrorId('source_circular')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'source_circular') }}
      </p>
    </div>
  </div>
</template>
