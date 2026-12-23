<script setup>
import { computed } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
import { REMITTANCE_AGENCY_OPTIONS } from '@/utils/remittanceDueDisplay.js'
import {
  LINE_DESCRIPTION_MAX_LENGTH,
  appendVoucherLine,
  canAddVoucherLine,
  canRemoveVoucherLine,
  removeVoucherLineAt,
} from '@/utils/disbursementVoucherForm.js'

const SELECT_PLACEHOLDER = 'Select account…'
const AMOUNT_MAX_LENGTH = 16
const REMITTANCE_MONTH_MAX_LENGTH = 7
const NO_REMITTANCE_LABEL = 'No remittance'
const LINES_ERROR_ID = 'voucher-lines-error'
const ERROR_ID_PREFIX = 'voucher-line'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  modelValue: { type: Array, required: true },
  accountOptions: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const canAddLine = computed(() => canAddVoucherLine(props.modelValue))
const canRemoveLine = computed(() => canRemoveVoucherLine(props.modelValue))

function changeLineField(lineIndex, fieldKey, fieldValue) {
  emit(
    'update:modelValue',
    props.modelValue.map((line, index) => (index === lineIndex ? { ...line, [fieldKey]: fieldValue } : line)),
  )
}

function addLine() {
  emit('update:modelValue', appendVoucherLine(props.modelValue))
}

function removeLine(lineIndex) {
  emit('update:modelValue', removeVoucherLineAt(props.modelValue, lineIndex))
}

function getLineError(lineIndex, fieldKey) {
  return props.fieldErrors[`lines.${lineIndex}.${fieldKey}`]?.[0] ?? ''
}

function getLineErrorId(lineIndex, fieldKey) {
  return `${ERROR_ID_PREFIX}-${lineIndex}-${fieldKey}-error`
}

function getLineDescribedBy(lineIndex, fieldKey) {
  return getLineError(lineIndex, fieldKey) ? getLineErrorId(lineIndex, fieldKey) : undefined
}
</script>

<template>
  <fieldset class="space-y-3">
    <legend class="mb-1 text-sm font-semibold text-ink">Lines</legend>
    <p v-if="fieldErrors.lines" :id="LINES_ERROR_ID" role="alert" class="text-xs text-danger">{{ fieldErrors.lines[0] }}</p>
    <div class="overflow-x-auto">
      <div class="min-w-144 space-y-2">
        <div
          v-for="(line, lineIndex) in modelValue"
          :key="lineIndex"
          class="grid grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)_8rem_auto] items-start gap-2"
        >
          <div class="min-w-0">
            <select
              :value="line.account_id"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-label="`Account for line ${lineIndex + 1}`"
              :aria-invalid="Boolean(getLineError(lineIndex, 'account_id'))"
              :aria-describedby="getLineDescribedBy(lineIndex, 'account_id')"
              @change="changeLineField(lineIndex, 'account_id', $event.target.value)"
            >
              <option value="" disabled>{{ SELECT_PLACEHOLDER }}</option>
              <option v-for="accountOption in accountOptions" :key="accountOption.value" :value="accountOption.value">
                {{ accountOption.label }}
              </option>
            </select>
            <p
              v-if="getLineError(lineIndex, 'account_id')"
              :id="getLineErrorId(lineIndex, 'account_id')"
              class="mt-1 text-xs text-danger"
            >
              {{ getLineError(lineIndex, 'account_id') }}
            </p>
          </div>
          <div class="min-w-0">
            <input
              type="text"
              placeholder="Description"
              autocomplete="off"
              :maxlength="LINE_DESCRIPTION_MAX_LENGTH"
              :value="line.description"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-label="`Description for line ${lineIndex + 1}`"
              :aria-invalid="Boolean(getLineError(lineIndex, 'description'))"
              :aria-describedby="getLineDescribedBy(lineIndex, 'description')"
              @input="changeLineField(lineIndex, 'description', $event.target.value)"
            />
            <p
              v-if="getLineError(lineIndex, 'description')"
              :id="getLineErrorId(lineIndex, 'description')"
              class="mt-1 text-xs text-danger"
            >
              {{ getLineError(lineIndex, 'description') }}
            </p>
          </div>
          <div>
            <input
              type="text"
              inputmode="decimal"
              placeholder="Amount"
              autocomplete="off"
              :maxlength="AMOUNT_MAX_LENGTH"
              :value="line.amount"
              :class="INPUT_CLASS"
              class="text-right tabular-nums"
              :disabled="isDisabled"
              :aria-label="`Amount for line ${lineIndex + 1}`"
              :aria-invalid="Boolean(getLineError(lineIndex, 'amount'))"
              :aria-describedby="getLineDescribedBy(lineIndex, 'amount')"
              @input="changeLineField(lineIndex, 'amount', $event.target.value)"
            />
            <p v-if="getLineError(lineIndex, 'amount')" :id="getLineErrorId(lineIndex, 'amount')" class="mt-1 text-xs text-danger">
              {{ getLineError(lineIndex, 'amount') }}
            </p>
          </div>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :disabled="isDisabled || !canRemoveLine"
            :aria-label="`Remove line ${lineIndex + 1}`"
            @click="removeLine(lineIndex)"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </button>
          <div class="col-span-full grid grid-cols-[minmax(0,2fr)_minmax(0,1.5fr)] gap-2">
            <div class="min-w-0">
              <select
                :value="line.remittance_agency"
                :class="INPUT_CLASS"
                :disabled="isDisabled"
                :aria-label="`Remittance agency for line ${lineIndex + 1}`"
                :aria-invalid="Boolean(getLineError(lineIndex, 'remittance_agency'))"
                :aria-describedby="getLineDescribedBy(lineIndex, 'remittance_agency')"
                @change="changeLineField(lineIndex, 'remittance_agency', $event.target.value)"
              >
                <option value="">{{ NO_REMITTANCE_LABEL }}</option>
                <option v-for="agencyOption in REMITTANCE_AGENCY_OPTIONS" :key="agencyOption.value" :value="agencyOption.value">
                  {{ agencyOption.label }}
                </option>
              </select>
              <p
                v-if="getLineError(lineIndex, 'remittance_agency')"
                :id="getLineErrorId(lineIndex, 'remittance_agency')"
                class="mt-1 text-xs text-danger"
              >
                {{ getLineError(lineIndex, 'remittance_agency') }}
              </p>
            </div>
            <div class="min-w-0">
              <input
                type="text"
                placeholder="YYYY-MM"
                autocomplete="off"
                :maxlength="REMITTANCE_MONTH_MAX_LENGTH"
                :value="line.remittance_month"
                :class="INPUT_CLASS"
                :disabled="isDisabled"
                :aria-label="`Remittance month for line ${lineIndex + 1}`"
                :aria-invalid="Boolean(getLineError(lineIndex, 'remittance_month'))"
                :aria-describedby="getLineDescribedBy(lineIndex, 'remittance_month')"
                @input="changeLineField(lineIndex, 'remittance_month', $event.target.value)"
              />
              <p
                v-if="getLineError(lineIndex, 'remittance_month')"
                :id="getLineErrorId(lineIndex, 'remittance_month')"
                class="mt-1 text-xs text-danger"
              >
                {{ getLineError(lineIndex, 'remittance_month') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
    <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isDisabled || !canAddLine" @click="addLine">
      <Plus :size="16" aria-hidden="true" />
      Add line
    </button>
  </fieldset>
</template>
