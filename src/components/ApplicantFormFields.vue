<script setup>
import RequirementFileControl from '@/components/RequirementFileControl.vue'
import { APPLICANT_SOURCE_OPTIONS } from '@/utils/applicantDisplay.js'
import { ADDRESS_MAX_LENGTH, CONTACT_MAX_LENGTH, NAME_MAX_LENGTH, PERSONAL_EMAIL_MAX_LENGTH } from '@/utils/hrEmployeeForm.js'
import { FILE_URL_REVOKE_DELAY_MS } from '@/utils/requirementFileView.js'

const FIELD_ID_PREFIX = 'applicant-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'
const TEXT_FIELDS = Object.freeze([
  { key: 'last_name', label: 'Last name', type: 'text', maxLength: NAME_MAX_LENGTH },
  { key: 'first_name', label: 'First name', type: 'text', maxLength: NAME_MAX_LENGTH },
  { key: 'middle_name', label: 'Middle name', type: 'text', maxLength: NAME_MAX_LENGTH },
  { key: 'birth_date', label: 'Birth date', type: 'date', maxLength: null },
  { key: 'email', label: 'Email', type: 'email', maxLength: PERSONAL_EMAIL_MAX_LENGTH },
  { key: 'contact', label: 'Contact', type: 'text', maxLength: CONTACT_MAX_LENGTH },
])
const OPTIONAL_KEYS = Object.freeze(['middle_name', 'birth_date', 'email', 'contact'])

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  currentResumeText: { type: String, default: '' },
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

function previewFile() {
  const previewUrl = URL.createObjectURL(props.modelValue.resume)
  window.open(previewUrl, '_blank')
  setTimeout(() => URL.revokeObjectURL(previewUrl), FILE_URL_REVOKE_DELAY_MS)
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-2">
      <div v-for="textField in TEXT_FIELDS" :key="textField.key">
        <label :for="getFieldId(textField.key)" :class="LABEL_CLASS">
          {{ textField.label }}
          <span v-if="OPTIONAL_KEYS.includes(textField.key)" class="font-normal text-ink-muted">(optional)</span>
        </label>
        <input
          :id="getFieldId(textField.key)"
          :type="textField.type"
          :maxlength="textField.maxLength ?? undefined"
          :value="modelValue[textField.key]"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError(textField.key))"
          :aria-describedby="getDescribedBy(textField.key)"
          @input="updateField(textField.key, $event.target.value)"
        />
        <p v-if="getFieldError(textField.key)" :id="getErrorId(textField.key)" :class="ERROR_CLASS">{{ getFieldError(textField.key) }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('source')" :class="LABEL_CLASS">Source <span class="font-normal text-ink-muted">(optional)</span></label>
      <select
        :id="getFieldId('source')"
        :value="modelValue.source"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('source'))"
        :aria-describedby="getDescribedBy('source')"
        @change="updateField('source', $event.target.value)"
      >
        <option value="">Not stated</option>
        <option v-for="option in APPLICANT_SOURCE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFieldError('source')" :id="getErrorId('source')" :class="ERROR_CLASS">{{ getFieldError('source') }}</p>
    </div>

    <div>
      <label :for="getFieldId('address')" :class="LABEL_CLASS">Address <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('address')"
        rows="2"
        :maxlength="ADDRESS_MAX_LENGTH"
        :value="modelValue.address"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('address'))"
        :aria-describedby="getDescribedBy('address')"
        @input="updateField('address', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('address')" :id="getErrorId('address')" :class="ERROR_CLASS">{{ getFieldError('address') }}</p>
    </div>

    <div>
      <span :class="LABEL_CLASS">Resume <span class="font-normal text-ink-muted">(optional)</span></span>
      <p v-if="currentResumeText !== ''" class="mb-1 text-xs text-ink-muted">Stored resume: {{ currentResumeText }} — attach a file to replace it</p>
      <RequirementFileControl
        :file="modelValue.resume"
        :file-error="getFieldError('resume')"
        :is-disabled="isDisabled"
        @pick="updateField('resume', $event)"
        @remove="updateField('resume', null)"
        @view="previewFile"
      />
    </div>
  </div>
</template>
