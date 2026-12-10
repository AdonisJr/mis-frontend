<script setup>
import { VOUCHER_METHOD_OPTIONS, VOUCHER_STATUS_OPTIONS } from '@/utils/disbursementVoucherDisplay.js'

const FROM_LABEL = 'From'
const TO_LABEL = 'To'
const STATUS_LABEL = 'Status'
const ALL_STATUSES_LABEL = 'All statuses'
const PAYEE_LABEL = 'Payee'
const ALL_PAYEES_LABEL = 'All payees'
const METHOD_LABEL = 'Method'
const ALL_METHODS_LABEL = 'All methods'
const DATE_FROM_ID = 'voucher-date-from'
const DATE_TO_ID = 'voucher-date-to'
const STATUS_ID = 'voucher-status-filter'
const PAYEE_ID = 'voucher-payee-filter'
const METHOD_ID = 'voucher-method-filter'
const RANGE_ERROR_ID = 'voucher-range-error'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  filters: { type: Object, required: true },
  payeeOptions: { type: Array, required: true },
  dateRangeError: { type: String, default: '' },
})

const emit = defineEmits(['change'])

function emitChange(filterKey, filterEvent) {
  emit('change', { key: filterKey, value: filterEvent.target.value })
}
</script>

<template>
  <div class="border-b border-line px-4 py-3">
    <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div class="sm:w-40">
        <label :for="DATE_FROM_ID" :class="LABEL_CLASS">{{ FROM_LABEL }}</label>
        <input :id="DATE_FROM_ID" type="date" :value="filters.dateFrom" :class="INPUT_CLASS" @input="emitChange('dateFrom', $event)" />
      </div>
      <div class="sm:w-40">
        <label :for="DATE_TO_ID" :class="LABEL_CLASS">{{ TO_LABEL }}</label>
        <input
          :id="DATE_TO_ID"
          type="date"
          :value="filters.dateTo"
          :class="INPUT_CLASS"
          :aria-invalid="Boolean(dateRangeError)"
          :aria-describedby="dateRangeError ? RANGE_ERROR_ID : undefined"
          @input="emitChange('dateTo', $event)"
        />
      </div>
      <div class="sm:w-40">
        <label :for="STATUS_ID" :class="LABEL_CLASS">{{ STATUS_LABEL }}</label>
        <select :id="STATUS_ID" :value="filters.status" :class="INPUT_CLASS" @change="emitChange('status', $event)">
          <option value="">{{ ALL_STATUSES_LABEL }}</option>
          <option v-for="statusOption in VOUCHER_STATUS_OPTIONS" :key="statusOption.value" :value="statusOption.value">
            {{ statusOption.label }}
          </option>
        </select>
      </div>
      <div class="sm:min-w-48 sm:flex-1">
        <label :for="PAYEE_ID" :class="LABEL_CLASS">{{ PAYEE_LABEL }}</label>
        <select :id="PAYEE_ID" :value="filters.payeeId" :class="INPUT_CLASS" @change="emitChange('payeeId', $event)">
          <option value="">{{ ALL_PAYEES_LABEL }}</option>
          <option v-for="payeeOption in payeeOptions" :key="payeeOption.value" :value="payeeOption.value">
            {{ payeeOption.label }}
          </option>
        </select>
      </div>
      <div class="sm:w-40">
        <label :for="METHOD_ID" :class="LABEL_CLASS">{{ METHOD_LABEL }}</label>
        <select :id="METHOD_ID" :value="filters.paymentMethod" :class="INPUT_CLASS" @change="emitChange('paymentMethod', $event)">
          <option value="">{{ ALL_METHODS_LABEL }}</option>
          <option v-for="methodOption in VOUCHER_METHOD_OPTIONS" :key="methodOption.value" :value="methodOption.value">
            {{ methodOption.label }}
          </option>
        </select>
      </div>
    </div>
    <p v-if="dateRangeError" :id="RANGE_ERROR_ID" role="alert" class="mt-2 text-xs text-danger">{{ dateRangeError }}</p>
  </div>
</template>
