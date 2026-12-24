<script setup>
import {
  REASON_MAX_LENGTH,
  REQUESTED_VALUES_KEY,
} from '@/utils/changeRequestForm.js'
import {
  ADDRESS_MAX_LENGTH,
  CONTACT_MAX_LENGTH,
  EMERGENCY_NAME_MAX_LENGTH,
  EMERGENCY_NUMBER_MAX_LENGTH,
  EMERGENCY_RELATIONSHIP_MAX_LENGTH,
  PERSONAL_EMAIL_MAX_LENGTH,
} from '@/utils/hrEmployeeForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'change-request-'
const HINT_TEXT = 'Change only what is wrong. HR reviews every request.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const TEXT_FIELDS = Object.freeze([
  { key: 'contact', label: 'Contact', type: 'tel', maxLength: CONTACT_MAX_LENGTH },
  { key: 'personal_email', label: 'Personal email', type: 'email', maxLength: PERSONAL_EMAIL_MAX_LENGTH },
  { key: 'emergency_contact_name', label: 'Emergency contact', type: 'text', maxLength: EMERGENCY_NAME_MAX_LENGTH },
  { key: 'emergency_contact_relationship', label: 'Emergency relationship', type: 'text', maxLength: EMERGENCY_RELATIONSHIP_MAX_LENGTH },
  { key: 'emergency_contact_number', label: 'Emergency number', type: 'tel', maxLength: EMERGENCY_NUMBER_MAX_LENGTH },
])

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
    <p class="text-sm text-ink-muted">{{ HINT_TEXT }}</p>
    <p v-if="getFirstFieldError(fieldErrors, REQUESTED_VALUES_KEY)" role="alert" class="text-sm font-semibold text-danger">
      {{ getFirstFieldError(fieldErrors, REQUESTED_VALUES_KEY) }}
    </p>

    <div>
      <label :for="getFieldId('address')" class="mb-1 block text-sm font-semibold text-ink">Address</label>
      <textarea
        :id="getFieldId('address')"
        rows="2"
        :maxlength="ADDRESS_MAX_LENGTH"
        :value="modelValue.address"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'address'))"
        :aria-describedby="getDescribedBy('address')"
        @input="updateField('address', $event.target.value)"
      ></textarea>
      <p v-if="getFirstFieldError(fieldErrors, 'address')" :id="getErrorId('address')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'address') }}
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div v-for="textField in TEXT_FIELDS" :key="textField.key">
        <label :for="getFieldId(textField.key)" class="mb-1 block text-sm font-semibold text-ink">{{ textField.label }}</label>
        <input
          :id="getFieldId(textField.key)"
          :type="textField.type"
          autocomplete="off"
          :maxlength="textField.maxLength"
          :value="modelValue[textField.key]"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, textField.key))"
          :aria-describedby="getDescribedBy(textField.key)"
          @input="updateField(textField.key, $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, textField.key)" :id="getErrorId(textField.key)" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, textField.key) }}
        </p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('reason')" class="mb-1 block text-sm font-semibold text-ink">Reason <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('reason')"
        rows="2"
        :maxlength="REASON_MAX_LENGTH"
        :value="modelValue.reason"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'reason'))"
        :aria-describedby="getDescribedBy('reason')"
        @input="updateField('reason', $event.target.value)"
      ></textarea>
      <p v-if="getFirstFieldError(fieldErrors, 'reason')" :id="getErrorId('reason')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'reason') }}
      </p>
    </div>
  </div>
</template>
