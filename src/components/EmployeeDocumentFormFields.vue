<script setup>
import RequirementFileControl from '@/components/RequirementFileControl.vue'
import { DOCUMENT_REMARKS_MAX_LENGTH } from '@/utils/employeeDocumentForm.js'

const FIELD_ID_PREFIX = 'employee-document-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PREVIEW_REVOKE_DELAY_MS = 60000

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  documentTypeOptions: { type: Array, default: () => [] },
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
  const previewUrl = URL.createObjectURL(props.modelValue.file)
  window.open(previewUrl, '_blank')
  setTimeout(() => URL.revokeObjectURL(previewUrl), PREVIEW_REVOKE_DELAY_MS)
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('hr_document_type_id')" class="mb-1 block text-sm font-semibold text-ink">Document type</label>
      <select
        :id="getFieldId('hr_document_type_id')"
        :value="modelValue.hr_document_type_id"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('hr_document_type_id'))"
        :aria-describedby="getDescribedBy('hr_document_type_id')"
        @change="updateField('hr_document_type_id', $event.target.value)"
      >
        <option value="">Choose…</option>
        <option v-for="option in documentTypeOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="getFieldError('hr_document_type_id')" :id="getErrorId('hr_document_type_id')" class="mt-1 text-xs text-danger">{{ getFieldError('hr_document_type_id') }}</p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('issue_date')" class="mb-1 block text-sm font-semibold text-ink">Issue date <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('issue_date')"
          type="date"
          :value="modelValue.issue_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('issue_date'))"
          :aria-describedby="getDescribedBy('issue_date')"
          @input="updateField('issue_date', $event.target.value)"
        />
        <p v-if="getFieldError('issue_date')" :id="getErrorId('issue_date')" class="mt-1 text-xs text-danger">{{ getFieldError('issue_date') }}</p>
      </div>
      <div>
        <label :for="getFieldId('expiry_date')" class="mb-1 block text-sm font-semibold text-ink">Expiry date <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('expiry_date')"
          type="date"
          :value="modelValue.expiry_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('expiry_date'))"
          :aria-describedby="getDescribedBy('expiry_date')"
          @input="updateField('expiry_date', $event.target.value)"
        />
        <p v-if="getFieldError('expiry_date')" :id="getErrorId('expiry_date')" class="mt-1 text-xs text-danger">{{ getFieldError('expiry_date') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('remarks')" class="mb-1 block text-sm font-semibold text-ink">Remarks <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('remarks')"
        rows="2"
        :maxlength="DOCUMENT_REMARKS_MAX_LENGTH"
        :value="modelValue.remarks"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('remarks'))"
        :aria-describedby="getDescribedBy('remarks')"
        @input="updateField('remarks', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('remarks')" :id="getErrorId('remarks')" class="mt-1 text-xs text-danger">{{ getFieldError('remarks') }}</p>
    </div>

    <div>
      <span class="mb-1 block text-sm font-semibold text-ink">File</span>
      <RequirementFileControl
        :file="modelValue.file"
        :file-error="getFieldError('file')"
        :is-disabled="isDisabled"
        @pick="updateField('file', $event)"
        @remove="updateField('file', null)"
        @view="previewFile"
      />
    </div>
  </div>
</template>
