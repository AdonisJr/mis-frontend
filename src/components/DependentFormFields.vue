<script setup>
import { DEPENDENT_RELATIONSHIP_OPTIONS } from '@/utils/dependentDisplay.js'
import { NAME_MAX_LENGTH } from '@/utils/dependentForm.js'
import { SEX_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const NAME_INPUTS = Object.freeze([
  { key: 'last_name', label: 'Last name' },
  { key: 'first_name', label: 'First name' },
  { key: 'middle_name', label: 'Middle name (optional)' },
])
const SELECT_INPUTS = Object.freeze([
  { key: 'relationship', label: 'Relationship', blankLabel: 'Choose a relationship', options: DEPENDENT_RELATIONSHIP_OPTIONS },
  { key: 'sex', label: 'Sex', blankLabel: 'Choose', options: SEX_OPTIONS },
])

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  idPrefix: { type: String, required: true },
  todayIso: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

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
    <div v-for="nameInput in NAME_INPUTS" :key="nameInput.key">
      <label :for="getFieldId(nameInput.key)" :class="LABEL_CLASS">{{ nameInput.label }}</label>
      <input
        :id="getFieldId(nameInput.key)"
        type="text"
        autocomplete="off"
        :maxlength="NAME_MAX_LENGTH"
        :value="modelValue[nameInput.key]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError(nameInput.key))"
        :aria-describedby="getDescribedBy(nameInput.key)"
        @input="updateField(nameInput.key, $event.target.value)"
      />
      <p v-if="getError(nameInput.key)" :id="`${getFieldId(nameInput.key)}-error`" class="mt-1 text-xs text-danger">
        {{ getError(nameInput.key) }}
      </p>
    </div>

    <div v-for="selectInput in SELECT_INPUTS" :key="selectInput.key">
      <label :for="getFieldId(selectInput.key)" :class="LABEL_CLASS">{{ selectInput.label }}</label>
      <select
        :id="getFieldId(selectInput.key)"
        :value="modelValue[selectInput.key]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError(selectInput.key))"
        :aria-describedby="getDescribedBy(selectInput.key)"
        @change="updateField(selectInput.key, $event.target.value)"
      >
        <option value="">{{ selectInput.blankLabel }}</option>
        <option v-for="option in selectInput.options" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getError(selectInput.key)" :id="`${getFieldId(selectInput.key)}-error`" class="mt-1 text-xs text-danger">
        {{ getError(selectInput.key) }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('birth_date')" :class="LABEL_CLASS">Birth date</label>
      <input
        :id="getFieldId('birth_date')"
        type="date"
        :max="todayIso"
        :value="modelValue.birth_date"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getError('birth_date'))"
        :aria-describedby="getDescribedBy('birth_date')"
        @input="updateField('birth_date', $event.target.value)"
      />
      <p v-if="getError('birth_date')" :id="`${getFieldId('birth_date')}-error`" class="mt-1 text-xs text-danger">
        {{ getError('birth_date') }}
      </p>
    </div>

    <div>
      <label class="inline-flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          class="accent-accent focus-visible:ring-2 ring-focus ring-offset-1"
          :checked="modelValue.is_pwd"
          :disabled="isDisabled"
          @change="updateField('is_pwd', $event.target.checked)"
        />
        Person with disability (PWD)
      </label>
      <p v-if="getError('is_pwd')" class="mt-1 text-xs text-danger">{{ getError('is_pwd') }}</p>
    </div>
  </div>
</template>
