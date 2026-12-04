<script setup>
import { PAYMENT_STATUS_OPTIONS } from '@/utils/paymentSearch.js'
import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'

const FROM_LABEL = 'From'
const TO_LABEL = 'To'
const STATUS_LABEL = 'Status'
const ALL_STATUSES_LABEL = 'All statuses'
const SEARCH_LABEL = 'Search'
const SEARCH_PLACEHOLDER = 'Deposit or slip no.'
const DATE_FROM_ID = 'deposit-date-from'
const DATE_TO_ID = 'deposit-date-to'
const STATUS_ID = 'deposit-status-filter'
const SEARCH_ID = 'deposit-search'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  dateFrom: { type: String, required: true },
  dateTo: { type: String, required: true },
  status: { type: String, required: true },
  search: { type: String, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:dateFrom', 'update:dateTo', 'update:status', 'update:search'])
</script>

<template>
  <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:flex-wrap sm:items-end">
    <div class="sm:w-40">
      <label :for="DATE_FROM_ID" :class="LABEL_CLASS">{{ FROM_LABEL }}</label>
      <input
        :id="DATE_FROM_ID"
        type="date"
        :value="dateFrom"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:dateFrom', $event.target.value)"
      />
    </div>
    <div class="sm:w-40">
      <label :for="DATE_TO_ID" :class="LABEL_CLASS">{{ TO_LABEL }}</label>
      <input
        :id="DATE_TO_ID"
        type="date"
        :value="dateTo"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:dateTo', $event.target.value)"
      />
    </div>
    <div class="sm:w-40">
      <label :for="STATUS_ID" :class="LABEL_CLASS">{{ STATUS_LABEL }}</label>
      <select
        :id="STATUS_ID"
        :value="status"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:status', $event.target.value)"
      >
        <option value="">{{ ALL_STATUSES_LABEL }}</option>
        <option v-for="statusOption in PAYMENT_STATUS_OPTIONS" :key="statusOption.value" :value="statusOption.value">
          {{ statusOption.label }}
        </option>
      </select>
    </div>
    <div class="sm:min-w-48 sm:flex-1">
      <label :for="SEARCH_ID" :class="LABEL_CLASS">{{ SEARCH_LABEL }}</label>
      <input
        :id="SEARCH_ID"
        type="search"
        :value="search"
        :placeholder="SEARCH_PLACEHOLDER"
        :maxlength="TEXT_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @input="emit('update:search', $event.target.value)"
      />
    </div>
  </div>
</template>
