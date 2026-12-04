<script setup>
import { computed } from 'vue'
import { buildUndepositedRows } from '@/utils/bankDepositDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const CASH_LABEL = 'Cash'
const CHECK_LABEL = 'Checks'
const REMAINING_LABEL = 'Remaining'
const EMPTY_TEXT = 'No verified day-end is waiting for deposit.'
const GROUP_LABEL = 'Verified day-ends to deposit'
const CLOSEOUTS_ERROR_KEY = 'closeouts'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-1.5 text-right text-sm tabular-nums text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  rows: { type: Array, required: true },
  lines: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  errorIndexById: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['toggle', 'update:cash', 'update:check'])

const groupError = computed(() => getFirstFieldError(props.fieldErrors, CLOSEOUTS_ERROR_KEY))
const pickerRows = computed(() =>
  buildUndepositedRows(props.rows).map((displayRow, rowIndex) => {
    const lineIndex = props.errorIndexById[displayRow.closeoutId]
    const errorPrefix = `${CLOSEOUTS_ERROR_KEY}.${lineIndex}`
    return {
      ...displayRow,
      closeoutRow: props.rows[rowIndex],
      line: props.lines[displayRow.closeoutId] ?? null,
      cashError: getFirstFieldError(props.fieldErrors, `${errorPrefix}.cash_amount`),
      checkError: getFirstFieldError(props.fieldErrors, `${errorPrefix}.check_amount`),
      amountError: getFirstFieldError(props.fieldErrors, `${errorPrefix}.amount`),
    }
  }),
)
</script>

<template>
  <fieldset class="space-y-2">
    <legend class="mb-1 text-sm font-semibold text-ink">{{ GROUP_LABEL }}</legend>
    <p v-if="pickerRows.length === 0" class="text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
    <div v-for="pickerRow in pickerRows" :key="pickerRow.key" class="rounded-md border border-line px-3 py-2">
      <div class="flex flex-wrap items-center gap-3">
        <label class="flex min-w-0 flex-1 items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            :checked="pickerRow.line !== null"
            class="size-4 rounded-md border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
            @change="emit('toggle', pickerRow.closeoutRow)"
          />
          <span class="font-semibold tabular-nums">{{ pickerRow.businessDateText }}</span>
          <span class="truncate text-ink-muted">{{ pickerRow.cashierName }}</span>
        </label>
        <p class="text-xs text-ink-muted">
          {{ REMAINING_LABEL }} <span class="font-semibold tabular-nums text-ink">{{ pickerRow.remainingText }}</span>
        </p>
      </div>
      <div v-if="pickerRow.line !== null" class="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label :for="`deposit-cash-${pickerRow.key}`" class="mb-1 block text-xs font-semibold text-ink">{{ CASH_LABEL }}</label>
          <input
            :id="`deposit-cash-${pickerRow.key}`"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            :value="pickerRow.line.cash"
            :class="INPUT_CLASS"
            :aria-invalid="pickerRow.cashError !== '' || pickerRow.amountError !== ''"
            @input="emit('update:cash', pickerRow.closeoutId, $event.target.value)"
          />
          <p v-if="pickerRow.cashError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ pickerRow.cashError }}</p>
        </div>
        <div>
          <label :for="`deposit-check-${pickerRow.key}`" class="mb-1 block text-xs font-semibold text-ink">{{ CHECK_LABEL }}</label>
          <input
            :id="`deposit-check-${pickerRow.key}`"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            :value="pickerRow.line.check"
            :class="INPUT_CLASS"
            :aria-invalid="pickerRow.checkError !== '' || pickerRow.amountError !== ''"
            @input="emit('update:check', pickerRow.closeoutId, $event.target.value)"
          />
          <p v-if="pickerRow.checkError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ pickerRow.checkError }}</p>
        </div>
        <p v-if="pickerRow.amountError !== ''" role="alert" class="text-xs text-danger sm:col-span-2">{{ pickerRow.amountError }}</p>
      </div>
    </div>
    <p v-if="groupError !== ''" role="alert" class="text-xs text-danger">{{ groupError }}</p>
  </fieldset>
</template>
