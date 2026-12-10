<script setup>
import { computed } from 'vue'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import {
  buildPaymentDetailItems,
  buildVoucherLineRows,
  buildVoucherSignatures,
  buildVoucherTotalItems,
  formatVoucherNumber,
  getVoucherStatusChip,
} from '@/utils/disbursementVoucherDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const SHEET_TITLE = 'Disbursement voucher'
const LABEL_CLASS = 'w-36 shrink-0 text-ink-muted'
const HEADER_CLASS = 'px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const SIGNATURE_LABELS = Object.freeze(['Prepared by', 'Approved by', 'Received by'])

const props = defineProps({
  voucher: { type: Object, required: true },
  schoolName: { type: String, required: true },
})

const lineRows = computed(() => buildVoucherLineRows(props.voucher))
const totalItems = computed(() => buildVoucherTotalItems(props.voucher))
const paymentItems = computed(() => buildPaymentDetailItems(props.voucher))
const signatures = computed(() => buildVoucherSignatures(props.voucher))
const statusLabel = computed(() => getVoucherStatusChip(props.voucher.status)?.label ?? NO_VALUE_LABEL)
const signatureNames = computed(() => [signatures.value.preparedName, signatures.value.approvedName, ''])
const headerRows = computed(() => [
  { key: 'date', label: 'Date', valueText: formatDisplayDate(props.voucher.voucher_date) },
  { key: 'payee', label: 'Payee', valueText: props.voucher.payee?.name ?? NO_VALUE_LABEL },
  { key: 'tin', label: 'TIN', valueText: props.voucher.payee?.tin || NO_VALUE_LABEL },
  { key: 'particulars', label: 'Particulars', valueText: props.voucher.particulars },
  { key: 'reference', label: 'Reference no.', valueText: props.voucher.reference_no || NO_VALUE_LABEL },
])
</script>

<template>
  <article class="print-page-statement hidden print:block">
    <header class="mb-4 border-b border-line pb-3 text-center">
      <p class="font-display text-lg font-semibold text-ink">{{ schoolName }}</p>
      <h2 class="text-sm font-bold text-ink">{{ SHEET_TITLE }}</h2>
      <p class="mt-1 font-mono text-sm tabular-nums text-ink">{{ formatVoucherNumber(voucher) }} · {{ statusLabel }}</p>
    </header>

    <dl class="space-y-1.5 text-sm">
      <div v-for="headerRow in headerRows" :key="headerRow.key" class="flex gap-3">
        <dt :class="LABEL_CLASS">{{ headerRow.label }}</dt>
        <dd class="min-w-0 flex-1 text-ink">{{ headerRow.valueText }}</dd>
      </div>
    </dl>

    <table class="mt-4 w-full text-left text-sm">
      <thead>
        <tr>
          <th scope="col" :class="HEADER_CLASS">Account</th>
          <th scope="col" :class="HEADER_CLASS">Description</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="lineRow in lineRows" :key="lineRow.key" class="border-t border-line">
          <td class="px-2 py-1.5 text-ink">{{ lineRow.accountText }}</td>
          <td class="px-2 py-1.5 text-ink">{{ lineRow.descriptionText }}</td>
          <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ lineRow.amountText }}</td>
        </tr>
        <tr v-for="totalItem in totalItems" :key="totalItem.key" class="border-t border-line font-bold">
          <th scope="row" colspan="2" class="px-2 py-1.5 text-right text-ink">{{ totalItem.label }}</th>
          <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ totalItem.text }}</td>
        </tr>
      </tbody>
    </table>

    <dl class="mt-4 space-y-1.5 text-sm">
      <div v-for="paymentItem in paymentItems" :key="paymentItem.key" class="flex gap-3">
        <dt :class="LABEL_CLASS">{{ paymentItem.label }}</dt>
        <dd class="min-w-0 flex-1 text-ink">{{ paymentItem.text }}</dd>
      </div>
    </dl>

    <div class="mt-10 grid grid-cols-3 gap-6 text-center text-sm">
      <div v-for="(signatureLabel, signatureIndex) in SIGNATURE_LABELS" :key="signatureLabel">
        <p class="min-h-5 text-ink">{{ signatureNames[signatureIndex] }}</p>
        <p class="border-t border-ink pt-1 text-xs text-ink-muted">{{ signatureLabel }}</p>
      </div>
    </div>
  </article>
</template>
