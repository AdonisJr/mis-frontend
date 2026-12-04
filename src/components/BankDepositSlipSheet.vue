<script setup>
import { computed } from 'vue'
import { buildDepositSlipRows } from '@/utils/bankDepositDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { buildReceiptVoidText, isPaymentVoided } from '@/utils/paymentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const SHEET_TITLE = 'Bank deposit record'
const VOID_WATERMARK_TEXT = 'VOID'
const LABEL_CLASS = 'w-36 shrink-0 text-ink-muted'
const HEADER_CLASS = 'px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'

const props = defineProps({
  bankDeposit: { type: Object, required: true },
  schoolName: { type: String, required: true },
})

const isVoided = computed(() => isPaymentVoided(props.bankDeposit))
const voidText = computed(() => buildReceiptVoidText(props.bankDeposit))
const slip = computed(() => buildDepositSlipRows(props.bankDeposit))
const hasRemarks = computed(() => typeof props.bankDeposit.remarks === 'string' && props.bankDeposit.remarks.trim() !== '')
const bankAccountText = computed(() => {
  const bankAccount = props.bankDeposit.bank_account
  return bankAccount ? `${bankAccount.code} ${bankAccount.name}` : NO_VALUE_LABEL
})
const headerRows = computed(() => [
  { key: 'date', label: 'Deposit date', valueText: formatDisplayDate(props.bankDeposit.deposit_date) },
  { key: 'bank', label: 'Bank account', valueText: bankAccountText.value },
  { key: 'slip', label: 'Slip no.', valueText: props.bankDeposit.slip_reference, isMono: true },
  { key: 'by', label: 'Recorded by', valueText: props.bankDeposit.recorded_by?.name ?? NO_VALUE_LABEL },
  ...(hasRemarks.value ? [{ key: 'remarks', label: 'Remarks', valueText: props.bankDeposit.remarks }] : []),
])
</script>

<template>
  <article class="print-page-statement relative rounded-lg border border-line bg-surface p-6 print:border-0 print:p-0">
    <div v-if="isVoided" class="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span class="-rotate-12 select-none text-7xl font-bold text-danger opacity-25">{{ VOID_WATERMARK_TEXT }}</span>
    </div>

    <header class="mb-4 border-b border-line pb-3 text-center">
      <p class="font-display text-lg font-semibold text-ink">{{ schoolName }}</p>
      <h2 class="text-sm font-bold text-ink">{{ SHEET_TITLE }}</h2>
      <p class="mt-1 font-mono text-sm tabular-nums text-ink">{{ bankDeposit.deposit_number }}</p>
    </header>

    <dl class="space-y-1.5 text-sm">
      <div v-for="headerRow in headerRows" :key="headerRow.key" class="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
        <dt :class="LABEL_CLASS">{{ headerRow.label }}</dt>
        <dd class="min-w-0 flex-1 text-ink" :class="headerRow.isMono ? 'font-mono tabular-nums' : ''">
          {{ headerRow.valueText }}
        </dd>
      </div>
    </dl>

    <div class="mt-4 overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-parchment">
          <tr>
            <th scope="col" :class="HEADER_CLASS">Day-end</th>
            <th scope="col" :class="HEADER_CLASS">Cashier</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">Cash</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">Checks</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">Total</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="slipRow in slip.rows" :key="slipRow.key" class="border-t border-line">
            <td class="px-2 py-1.5 tabular-nums text-ink">{{ slipRow.dateText }}</td>
            <td class="px-2 py-1.5 text-ink">{{ slipRow.cashierName }}</td>
            <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ slipRow.cashText }}</td>
            <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ slipRow.checkText }}</td>
            <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ slipRow.amountText }}</td>
          </tr>
          <tr class="border-t border-line bg-parchment font-bold">
            <th scope="row" colspan="2" class="px-2 py-2 text-left text-ink">Deposit total</th>
            <td class="px-2 py-2 text-right tabular-nums text-ink">{{ slip.totals.cashText }}</td>
            <td class="px-2 py-2 text-right tabular-nums text-ink">{{ slip.totals.checkText }}</td>
            <td class="px-2 py-2 text-right tabular-nums text-ink">{{ slip.totals.amountText }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <p v-if="isVoided" class="mt-4 text-sm font-semibold text-danger">{{ voidText }}</p>
  </article>
</template>
