<script setup>
import { computed } from 'vue'
import { buildDenominationRows } from '@/utils/closeoutDenominations.js'
import {
  NOT_COUNTED_CAPTION,
  buildCloseoutReportItems,
  buildExpectedRows,
  buildNonCashReferenceRows,
  formatOverShort,
} from '@/utils/closeoutDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const REPORT_TITLE = 'Day-end report'
const LABEL_CLASS = 'w-40 shrink-0 text-ink-muted'
const HEADER_CLASS = 'px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const SIGNATURE_LABELS = Object.freeze(['Cashier', 'Verified by'])

const props = defineProps({
  closeout: { type: Object, required: true },
  schoolName: { type: String, required: true },
})

const reportItems = computed(() => buildCloseoutReportItems(props.closeout))
const expectedRows = computed(() => buildExpectedRows({ ...props.closeout, live_expected: null }))
const nonCashRows = computed(() => buildNonCashReferenceRows(props.closeout))
const denominationRows = computed(() => buildDenominationRows(props.closeout.denominations))
const hasRemark = computed(() => typeof props.closeout.remark === 'string' && props.closeout.remark.trim() !== '')
const summaryRows = computed(() => [
  { key: 'cash', label: 'Counted cash', valueText: formatPeso(props.closeout.counted_cash_total) },
  { key: 'check', label: 'Counted checks', valueText: formatPeso(props.closeout.counted_check_total) },
  { key: 'total', label: 'Counted total', valueText: formatPeso(props.closeout.counted_total), isStrong: true },
  { key: 'expected', label: 'Expected cash and checks', valueText: formatPeso(props.closeout.expected_cash_check_total) },
  { key: 'diff', label: 'Over / short', valueText: formatOverShort(props.closeout.over_short), isStrong: true },
])
const headerRows = computed(() => [
  { key: 'cashier', label: 'Cashier', valueText: reportItems.value.cashierName },
  { key: 'date', label: 'Business date', valueText: reportItems.value.dateText },
  { key: 'ar', label: 'AR range', valueText: reportItems.value.arRangeText },
  { key: 'voided', label: 'Voided ARs', valueText: reportItems.value.voidedArText },
  { key: 'submitted', label: 'Submitted by', valueText: reportItems.value.submittedByText || NO_VALUE_LABEL },
  { key: 'verified', label: 'Verified by', valueText: reportItems.value.verifiedByText || NO_VALUE_LABEL },
])
</script>

<template>
  <article class="print-page-statement rounded-lg border border-line bg-surface p-6 print:border-0 print:p-0">
    <header class="mb-4 border-b border-line pb-3 text-center">
      <p class="font-display text-lg font-semibold text-ink">{{ schoolName }}</p>
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
    </header>

    <dl class="space-y-1.5 text-sm">
      <div v-for="headerRow in headerRows" :key="headerRow.key" class="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
        <dt :class="LABEL_CLASS">{{ headerRow.label }}</dt>
        <dd class="min-w-0 flex-1 text-ink">{{ headerRow.valueText }}</dd>
      </div>
    </dl>

    <h3 class="mt-4 text-sm font-bold text-ink">Expected collections</h3>
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <tbody>
          <tr v-for="expectedRow in expectedRows" :key="expectedRow.key" class="border-t border-line">
            <th scope="row" class="px-2 py-1.5 text-left font-semibold text-ink">
              {{ expectedRow.label }}
              <span v-if="!expectedRow.isCounted" class="ml-1 text-xs font-normal text-ink-muted">{{ NOT_COUNTED_CAPTION }}</span>
            </th>
            <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ expectedRow.count }}</td>
            <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ expectedRow.totalText }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <template v-if="nonCashRows.length > 0">
      <h3 class="mt-4 text-sm font-bold text-ink">Check, e-wallet and bank transfer references</h3>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <tbody>
            <tr v-for="nonCashRow in nonCashRows" :key="nonCashRow.key" class="border-t border-line">
              <td class="px-2 py-1.5 font-mono text-xs tabular-nums text-ink">{{ nonCashRow.arNumber }}</td>
              <td class="px-2 py-1.5 text-ink">{{ nonCashRow.methodLabel }}</td>
              <td class="px-2 py-1.5 text-ink">{{ nonCashRow.referenceText }}</td>
              <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ nonCashRow.amountText }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <h3 class="mt-4 text-sm font-bold text-ink">Denomination count</h3>
    <div class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead>
          <tr>
            <th scope="col" :class="HEADER_CLASS">Denomination</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">Quantity</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="denominationRow in denominationRows" :key="denominationRow.code" class="border-t border-line">
            <td class="px-2 py-1 text-ink">{{ denominationRow.kindLabel }} {{ denominationRow.label }}</td>
            <td class="px-2 py-1 text-right tabular-nums text-ink">{{ denominationRow.quantity }}</td>
            <td class="px-2 py-1 text-right tabular-nums text-ink">{{ denominationRow.amountText }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <dl class="mt-4 space-y-1.5 text-sm">
      <div v-for="summaryRow in summaryRows" :key="summaryRow.key" class="flex gap-3">
        <dt :class="LABEL_CLASS">{{ summaryRow.label }}</dt>
        <dd class="tabular-nums text-ink" :class="summaryRow.isStrong ? 'font-bold' : ''">{{ summaryRow.valueText }}</dd>
      </div>
    </dl>

    <p v-if="hasRemark" class="mt-3 text-sm text-ink"><span class="font-semibold">Remark:</span> {{ closeout.remark }}</p>

    <div class="mt-10 grid grid-cols-2 gap-8 text-center text-xs text-ink-muted">
      <p v-for="signatureLabel in SIGNATURE_LABELS" :key="signatureLabel" class="border-t border-ink pt-1">
        {{ signatureLabel }}
      </p>
    </div>
  </article>
</template>
