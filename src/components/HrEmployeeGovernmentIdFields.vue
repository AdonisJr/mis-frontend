<script setup>

const FIELD_ID_PREFIX = 'hr-employee-'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const ID_MAX_LENGTH = 20
const STORED_HINT = 'Leave blank to keep the stored number.'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  isCreating: { type: Boolean, default: false },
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
    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('tin')" class="mb-1 block text-sm font-semibold text-ink">TIN <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('tin')"
          type="text"
          autocomplete="off"
          :maxlength="ID_MAX_LENGTH"
          inputmode="numeric"
          :value="modelValue.tin"
          :class="INPUT_CLASS"
          class="font-mono"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('tin'))"
          :aria-describedby="getDescribedBy('tin')"
          @input="updateField('tin', $event.target.value)"
        />
        <p v-if="!isCreating" class="mt-1 text-xs text-ink-muted">{{ STORED_HINT }}</p>
        <p v-if="getFieldError('tin')" :id="getErrorId('tin')" class="mt-1 text-xs text-danger">{{ getFieldError('tin') }}</p>
      </div>
      <div>
        <label :for="getFieldId('sss_no')" class="mb-1 block text-sm font-semibold text-ink">SSS no. <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('sss_no')"
          type="text"
          autocomplete="off"
          :maxlength="ID_MAX_LENGTH"
          inputmode="numeric"
          :value="modelValue.sss_no"
          :class="INPUT_CLASS"
          class="font-mono"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('sss_no'))"
          :aria-describedby="getDescribedBy('sss_no')"
          @input="updateField('sss_no', $event.target.value)"
        />
        <p v-if="!isCreating" class="mt-1 text-xs text-ink-muted">{{ STORED_HINT }}</p>
        <p v-if="getFieldError('sss_no')" :id="getErrorId('sss_no')" class="mt-1 text-xs text-danger">{{ getFieldError('sss_no') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('philhealth_no')" class="mb-1 block text-sm font-semibold text-ink">PhilHealth no. <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('philhealth_no')"
          type="text"
          autocomplete="off"
          :maxlength="ID_MAX_LENGTH"
          inputmode="numeric"
          :value="modelValue.philhealth_no"
          :class="INPUT_CLASS"
          class="font-mono"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('philhealth_no'))"
          :aria-describedby="getDescribedBy('philhealth_no')"
          @input="updateField('philhealth_no', $event.target.value)"
        />
        <p v-if="!isCreating" class="mt-1 text-xs text-ink-muted">{{ STORED_HINT }}</p>
        <p v-if="getFieldError('philhealth_no')" :id="getErrorId('philhealth_no')" class="mt-1 text-xs text-danger">{{ getFieldError('philhealth_no') }}</p>
      </div>
      <div>
        <label :for="getFieldId('pagibig_mid')" class="mb-1 block text-sm font-semibold text-ink">Pag-IBIG MID <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('pagibig_mid')"
          type="text"
          autocomplete="off"
          :maxlength="ID_MAX_LENGTH"
          inputmode="numeric"
          :value="modelValue.pagibig_mid"
          :class="INPUT_CLASS"
          class="font-mono"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('pagibig_mid'))"
          :aria-describedby="getDescribedBy('pagibig_mid')"
          @input="updateField('pagibig_mid', $event.target.value)"
        />
        <p v-if="!isCreating" class="mt-1 text-xs text-ink-muted">{{ STORED_HINT }}</p>
        <p v-if="getFieldError('pagibig_mid')" :id="getErrorId('pagibig_mid')" class="mt-1 text-xs text-danger">{{ getFieldError('pagibig_mid') }}</p>
      </div>
    </div>
  </div>
</template>
