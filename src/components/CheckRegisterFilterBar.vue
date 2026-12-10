<script setup>
import { VOUCHER_METHOD_OPTIONS } from '@/utils/disbursementVoucherDisplay.js'

const FROM_LABEL = 'From'
const TO_LABEL = 'To'
const SOURCE_LABEL = 'Source account'
const ALL_SOURCES_LABEL = 'All source accounts'
const METHOD_LABEL = 'Method'
const ALL_METHODS_LABEL = 'All methods'
const FROM_ID = 'check-register-from'
const TO_ID = 'check-register-to'
const SOURCE_ID = 'check-register-source'
const METHOD_ID = 'check-register-method'
const RANGE_ERROR_ID = 'check-register-range-error'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  from: { type: String, required: true },
  to: { type: String, required: true },
  sourceAccountId: { type: String, required: true },
  paymentMethod: { type: String, required: true },
  sourceAccountOptions: { type: Array, required: true },
  rangeError: { type: String, default: '' },
})

const emit = defineEmits(['update:from', 'update:to', 'update:source-account-id', 'update:payment-method'])
</script>

<template>
  <div class="border-b border-line px-4 py-3 print:hidden">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div class="sm:w-40">
        <label :for="FROM_ID" :class="LABEL_CLASS">{{ FROM_LABEL }}</label>
        <input :id="FROM_ID" type="date" :value="from" :class="INPUT_CLASS" @input="emit('update:from', $event.target.value)" />
      </div>
      <div class="sm:w-40">
        <label :for="TO_ID" :class="LABEL_CLASS">{{ TO_LABEL }}</label>
        <input
          :id="TO_ID"
          type="date"
          :value="to"
          :class="INPUT_CLASS"
          :aria-invalid="Boolean(rangeError)"
          :aria-describedby="rangeError ? RANGE_ERROR_ID : undefined"
          @input="emit('update:to', $event.target.value)"
        />
      </div>
      <div class="sm:min-w-48 sm:flex-1">
        <label :for="SOURCE_ID" :class="LABEL_CLASS">{{ SOURCE_LABEL }}</label>
        <select :id="SOURCE_ID" :value="sourceAccountId" :class="INPUT_CLASS" @change="emit('update:source-account-id', $event.target.value)">
          <option value="">{{ ALL_SOURCES_LABEL }}</option>
          <option v-for="accountOption in sourceAccountOptions" :key="accountOption.value" :value="accountOption.value">
            {{ accountOption.label }}
          </option>
        </select>
      </div>
      <div class="sm:w-44">
        <label :for="METHOD_ID" :class="LABEL_CLASS">{{ METHOD_LABEL }}</label>
        <select :id="METHOD_ID" :value="paymentMethod" :class="INPUT_CLASS" @change="emit('update:payment-method', $event.target.value)">
          <option value="">{{ ALL_METHODS_LABEL }}</option>
          <option v-for="methodOption in VOUCHER_METHOD_OPTIONS" :key="methodOption.value" :value="methodOption.value">
            {{ methodOption.label }}
          </option>
        </select>
      </div>
    </div>
    <p v-if="rangeError" :id="RANGE_ERROR_ID" role="alert" class="mt-2 text-xs text-danger">{{ rangeError }}</p>
  </div>
</template>
