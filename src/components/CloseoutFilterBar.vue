<script setup>
import { CLOSEOUT_STATUS_OPTIONS } from '@/utils/closeoutSearch.js'

const FROM_LABEL = 'From'
const TO_LABEL = 'To'
const CASHIER_LABEL = 'Cashier'
const ALL_CASHIERS_LABEL = 'All cashiers'
const STATUS_LABEL = 'Status'
const ALL_STATUSES_LABEL = 'All statuses'
const DATE_FROM_ID = 'closeout-date-from'
const DATE_TO_ID = 'closeout-date-to'
const CASHIER_ID = 'closeout-cashier-filter'
const STATUS_ID = 'closeout-status-filter'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

defineProps({
  dateFrom: { type: String, required: true },
  dateTo: { type: String, required: true },
  cashierId: { type: String, required: true },
  status: { type: String, required: true },
  cashiers: { type: Array, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:dateFrom', 'update:dateTo', 'update:cashierId', 'update:status'])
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
    <div class="sm:w-44">
      <label :for="CASHIER_ID" :class="LABEL_CLASS">{{ CASHIER_LABEL }}</label>
      <select
        :id="CASHIER_ID"
        :value="cashierId"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        @change="emit('update:cashierId', $event.target.value)"
      >
        <option value="">{{ ALL_CASHIERS_LABEL }}</option>
        <option v-for="cashier in cashiers" :key="cashier.id" :value="String(cashier.id)">{{ cashier.name }}</option>
      </select>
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
        <option v-for="statusOption in CLOSEOUT_STATUS_OPTIONS" :key="statusOption.value" :value="statusOption.value">
          {{ statusOption.label }}
        </option>
      </select>
    </div>
  </div>
</template>
