<script setup>
import RequirementFileControl from '@/components/RequirementFileControl.vue'
import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { CONTRACT_REMARKS_MAX_LENGTH } from '@/utils/employmentContractForm.js'

const FIELD_ID_PREFIX = 'employment-contract-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PREVIEW_REVOKE_DELAY_MS = 60000

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  positionOptions: { type: Array, default: () => [] },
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
    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('contract_type')" class="mb-1 block text-sm font-semibold text-ink">Contract type</label>
        <select
          :id="getFieldId('contract_type')"
          :value="modelValue.contract_type"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('contract_type'))"
          :aria-describedby="getDescribedBy('contract_type')"
          @change="updateField('contract_type', $event.target.value)"
        >
          <option value="">Choose…</option>
          <option v-for="option in EMPLOYMENT_TYPE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('contract_type')" :id="getErrorId('contract_type')" class="mt-1 text-xs text-danger">{{ getFieldError('contract_type') }}</p>
      </div>
      <div>
        <label :for="getFieldId('position_id')" class="mb-1 block text-sm font-semibold text-ink">Position <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('position_id')"
          :value="modelValue.position_id"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('position_id'))"
          :aria-describedby="getDescribedBy('position_id')"
          @change="updateField('position_id', $event.target.value)"
        >
          <option value="">No position</option>
          <option v-for="option in positionOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('position_id')" :id="getErrorId('position_id')" class="mt-1 text-xs text-danger">{{ getFieldError('position_id') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('start_date')" class="mb-1 block text-sm font-semibold text-ink">Start date</label>
        <input
          :id="getFieldId('start_date')"
          type="date"
          :value="modelValue.start_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('start_date'))"
          :aria-describedby="getDescribedBy('start_date')"
          @input="updateField('start_date', $event.target.value)"
        />
        <p v-if="getFieldError('start_date')" :id="getErrorId('start_date')" class="mt-1 text-xs text-danger">{{ getFieldError('start_date') }}</p>
      </div>
      <div>
        <label :for="getFieldId('end_date')" class="mb-1 block text-sm font-semibold text-ink">End date <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('end_date')"
          type="date"
          :value="modelValue.end_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('end_date'))"
          :aria-describedby="getDescribedBy('end_date')"
          @input="updateField('end_date', $event.target.value)"
        />
        <p v-if="getFieldError('end_date')" :id="getErrorId('end_date')" class="mt-1 text-xs text-danger">{{ getFieldError('end_date') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('rate_at_signing')" class="mb-1 block text-sm font-semibold text-ink">Rate at signing</label>
      <input
        :id="getFieldId('rate_at_signing')"
        type="text"
        autocomplete="off"
        inputmode="decimal"
        :value="modelValue.rate_at_signing"
        :class="INPUT_CLASS"
        class="tabular-nums"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('rate_at_signing'))"
        :aria-describedby="getDescribedBy('rate_at_signing')"
        @input="updateField('rate_at_signing', $event.target.value)"
      />
      <p v-if="getFieldError('rate_at_signing')" :id="getErrorId('rate_at_signing')" class="mt-1 text-xs text-danger">{{ getFieldError('rate_at_signing') }}</p>
    </div>

    <div>
      <label :for="getFieldId('remarks')" class="mb-1 block text-sm font-semibold text-ink">Remarks <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('remarks')"
        rows="2"
        :maxlength="CONTRACT_REMARKS_MAX_LENGTH"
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
