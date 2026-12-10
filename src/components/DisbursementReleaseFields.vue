<script setup>
import { computed } from 'vue'
import { VOUCHER_METHOD_BANK_TRANSFER, VOUCHER_METHOD_CHECK } from '@/utils/disbursementVoucherDisplay.js'
import { BANK_REFERENCE_MAX_LENGTH, CHECK_NUMBER_MAX_LENGTH } from '@/utils/disbursementReleaseForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'release-'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  paymentMethod: { type: String, required: true },
  methodText: { type: String, required: true },
  sourceAccountText: { type: String, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const isCheck = computed(() => props.paymentMethod === VOUCHER_METHOD_CHECK)
const isBankTransfer = computed(() => props.paymentMethod === VOUCHER_METHOD_BANK_TRANSFER)

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(errorKey) {
  return getFirstFieldError(props.fieldErrors, errorKey)
}

function getFieldId(errorKey) {
  return FIELD_ID_PREFIX + errorKey
}

function getDescribedBy(errorKey) {
  return getFieldError(errorKey) ? `${getFieldId(errorKey)}-error` : undefined
}
</script>

<template>
  <div class="space-y-4">
    <dl class="grid gap-2 rounded-md border border-line bg-page px-3 py-2 text-sm sm:grid-cols-2">
      <div>
        <dt class="text-xs text-ink-muted">Method</dt>
        <dd class="text-ink">{{ methodText }}</dd>
      </div>
      <div>
        <dt class="text-xs text-ink-muted">Source account</dt>
        <dd class="text-ink">{{ sourceAccountText }}</dd>
      </div>
    </dl>

    <div>
      <label :for="getFieldId('release_date')" :class="LABEL_CLASS">Release date</label>
      <input
        :id="getFieldId('release_date')"
        type="date"
        :value="modelValue.releaseDate"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('release_date'))"
        :aria-describedby="getDescribedBy('release_date')"
        @input="updateField('releaseDate', $event.target.value)"
      />
      <p v-if="getFieldError('release_date')" :id="getFieldId('release_date-error')" :class="ERROR_CLASS">
        {{ getFieldError('release_date') }}
      </p>
    </div>

    <div v-if="isCheck" class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('check_number')" :class="LABEL_CLASS">Check no.</label>
        <input
          :id="getFieldId('check_number')"
          type="text"
          autocomplete="off"
          :maxlength="CHECK_NUMBER_MAX_LENGTH + 1"
          :value="modelValue.checkNumber"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('check_number'))"
          :aria-describedby="getDescribedBy('check_number')"
          @input="updateField('checkNumber', $event.target.value)"
        />
        <p v-if="getFieldError('check_number')" :id="getFieldId('check_number-error')" :class="ERROR_CLASS">
          {{ getFieldError('check_number') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('check_date')" :class="LABEL_CLASS">Check date</label>
        <input
          :id="getFieldId('check_date')"
          type="date"
          :value="modelValue.checkDate"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('check_date'))"
          :aria-describedby="getDescribedBy('check_date')"
          @input="updateField('checkDate', $event.target.value)"
        />
        <p v-if="getFieldError('check_date')" :id="getFieldId('check_date-error')" :class="ERROR_CLASS">
          {{ getFieldError('check_date') }}
        </p>
      </div>
    </div>

    <div v-if="isBankTransfer">
      <label :for="getFieldId('bank_reference')" :class="LABEL_CLASS">Bank reference</label>
      <input
        :id="getFieldId('bank_reference')"
        type="text"
        autocomplete="off"
        :maxlength="BANK_REFERENCE_MAX_LENGTH + 1"
        :value="modelValue.bankReference"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('bank_reference'))"
        :aria-describedby="getDescribedBy('bank_reference')"
        @input="updateField('bankReference', $event.target.value)"
      />
      <p v-if="getFieldError('bank_reference')" :id="getFieldId('bank_reference-error')" :class="ERROR_CLASS">
        {{ getFieldError('bank_reference') }}
      </p>
    </div>
  </div>
</template>
