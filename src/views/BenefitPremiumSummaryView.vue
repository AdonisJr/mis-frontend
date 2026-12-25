<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import GovernmentReportTable from '@/components/GovernmentReportTable.vue'
import RemittanceDueFilterBar from '@/components/RemittanceDueFilterBar.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { fetchPremiumSummary } from '@/services/benefitReportService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { findYearError } from '@/utils/accountingPeriodDisplay.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  PREMIUM_SUMMARY_COLUMNS,
  buildPremiumSummaryCsv,
  buildPremiumSummaryCsvFileName,
  buildPremiumSummaryPrintItems,
  buildPremiumSummaryRows,
  buildRunCountNote,
} from '@/utils/benefitReportDisplay.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { buildRemittanceParams, createRemittanceFilters } from '@/utils/remittanceDueDisplay.js'

const REPORT_TITLE = 'Benefit premium summary'
const EMPTY_TEXT = 'Choose a month to see the premiums.'
const LOAD_FAILED_MESSAGE = 'Could not load the premium summary.'

const toast = useToast()

const filters = ref(createRemittanceFilters(getManilaTodayIso(new Date())))
const summary = ref(null)
const isLoading = ref(false)
let summaryRequestId = 0

const yearError = computed(() => findYearError(filters.value.year))
const summaryRows = computed(() => buildPremiumSummaryRows(summary.value))
const runNote = computed(() => buildRunCountNote(summary.value))
const printItems = computed(() => buildPremiumSummaryPrintItems(summary.value))
const isActionsDisabled = computed(() => isLoading.value || summary.value === null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadSummary() {
  const summaryParams = buildRemittanceParams(filters.value)
  const requestId = ++summaryRequestId
  summary.value = null
  isLoading.value = summaryParams !== null
  if (summaryParams === null) return
  try {
    const summaryResponse = await fetchPremiumSummary(summaryParams)
    if (requestId !== summaryRequestId) return
    summary.value = summaryResponse?.benefit_premium_summary ?? null
  } catch (error) {
    if (requestId !== summaryRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === summaryRequestId) isLoading.value = false
  }
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadSummary()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildPremiumSummaryCsvFileName(summary.value), buildPremiumSummaryCsv(summary.value))
}

onMounted(loadSummary)
</script>

<template>
  <section class="print-page-statement rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <ReportActions :is-disabled="isActionsDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <RemittanceDueFilterBar
      :month="filters.month"
      :year="filters.year"
      :year-error="yearError"
      @update:month="changeFilter('month', $event)"
      @update:year="changeFilter('year', $event)"
    />
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />

    <p v-if="runNote" class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ runNote }}</p>
    <GovernmentReportTable :columns="PREMIUM_SUMMARY_COLUMNS" :rows="summaryRows" :is-loading="isLoading" :empty-text="EMPTY_TEXT" />
  </section>
</template>
