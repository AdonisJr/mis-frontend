<script setup>
import { computed } from 'vue'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const SHEET_TITLE = 'Government subsidy claim'
const SIGNATURE_LABELS = ['Prepared by', 'Certified correct', 'Received by']
const LABEL_CLASS = 'w-32 shrink-0 text-ink-muted'
const HEADER_CLASS = 'px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'

const props = defineProps({
  claim: { type: Object, required: true },
  printRows: { type: Array, required: true },
  totalText: { type: String, required: true },
  schoolName: { type: String, required: true },
})

const headerRows = computed(() => [
  { key: 'year', label: 'School year', valueText: props.claim.school_year?.name ?? NO_VALUE_LABEL },
  { key: 'program', label: 'Program', valueText: props.claim.program?.name ?? NO_VALUE_LABEL },
  { key: 'date', label: 'Claim date', valueText: formatDisplayDate(props.claim.claim_date) },
  { key: 'reference', label: 'Reference no.', valueText: props.claim.reference_no || NO_VALUE_LABEL },
])
</script>

<template>
  <article class="print-page-statement rounded-lg border border-line bg-surface p-6 print:border-0 print:p-0">
    <header class="mb-4 border-b border-line pb-3 text-center">
      <p class="font-display text-lg font-semibold text-ink">{{ schoolName }}</p>
      <h2 class="text-sm font-bold text-ink">{{ SHEET_TITLE }}</h2>
      <p class="mt-1 font-mono text-sm tabular-nums text-ink">{{ claim.claim_number }}</p>
    </header>

    <dl class="space-y-1.5 text-sm">
      <div v-for="headerRow in headerRows" :key="headerRow.key" class="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
        <dt :class="LABEL_CLASS">{{ headerRow.label }}</dt>
        <dd class="min-w-0 flex-1 text-ink">{{ headerRow.valueText }}</dd>
      </div>
    </dl>

    <div class="mt-4 overflow-x-auto">
      <table class="w-full text-left text-sm">
        <thead class="bg-parchment">
          <tr>
            <th scope="col" :class="HEADER_CLASS">No.</th>
            <th scope="col" :class="HEADER_CLASS">Student</th>
            <th scope="col" :class="HEADER_CLASS">LRN</th>
            <th scope="col" :class="HEADER_CLASS">Reference no.</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="printRow in printRows" :key="printRow.key" class="border-t border-line">
            <td class="px-2 py-1.5 tabular-nums text-ink">{{ printRow.number }}</td>
            <td class="px-2 py-1.5 text-ink">{{ printRow.studentName }}</td>
            <td class="px-2 py-1.5 tabular-nums text-ink">{{ printRow.lrn }}</td>
            <td class="px-2 py-1.5 text-ink">{{ printRow.referenceText }}</td>
            <td class="px-2 py-1.5 text-right tabular-nums text-ink">{{ printRow.amountText }}</td>
          </tr>
          <tr class="border-t border-line bg-parchment font-bold">
            <th scope="row" colspan="4" class="px-2 py-2 text-left text-ink">Total</th>
            <td class="px-2 py-2 text-right tabular-nums text-ink">{{ totalText }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3">
      <div v-for="signatureLabel in SIGNATURE_LABELS" :key="signatureLabel" class="border-t border-ink pt-1 text-center text-xs text-ink-muted">
        {{ signatureLabel }}
      </div>
    </div>
  </article>
</template>
