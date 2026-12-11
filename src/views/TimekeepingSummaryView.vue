<script setup>
import { computed, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import PayPeriodPickerPanelView from '@/views/PayPeriodPickerPanelView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchTimekeepingSummary } from '@/services/timekeepingService.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { formatPeriodRange, getPeriodStatusChip } from '@/utils/payPeriodDisplay.js'
import { buildPrintItem } from '@/utils/reportDisplay.js'
import {
  SUMMARY_COLUMNS,
  buildSummaryCsv,
  buildSummaryCsvFileName,
  buildSummaryRows,
} from '@/utils/timekeepingSummaryDisplay.js'

const REPORT_TITLE = 'Timekeeping period summary'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No employees in this pay period.'
const LOAD_FAILED_MESSAGE = 'Could not load the period summary.'
const NOT_STARTED_TEXT = 'Not started'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const summary = ref(null)
const selectedPeriod = ref(null)
const isLoading = ref(false)
let summaryRequestId = 0

const toast = useToast()

const rows = computed(() => buildSummaryRows(summary.value))
const isActionsDisabled = computed(() => isLoading.value || summary.value === null)
const asOfText = computed(() => {
  if (summary.value === null) return ''
  return summary.value.as_of ? `As of ${formatDisplayDate(summary.value.as_of)}` : NOT_STARTED_TEXT
})
const printItems = computed(() => [
  buildPrintItem('Pay schedule', selectedPeriod.value?.schedule_name),
  buildPrintItem('Period', selectedPeriod.value ? formatPeriodRange(selectedPeriod.value) : ''),
  buildPrintItem('Status', selectedPeriod.value ? getPeriodStatusChip(selectedPeriod.value.status).label : ''),
  buildPrintItem('As of', asOfText.value),
])

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadSummary() {
  const requestId = ++summaryRequestId
  summary.value = null
  if (selectedPeriod.value === null) {
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const summaryResponse = await fetchTimekeepingSummary(selectedPeriod.value.id)
    if (requestId !== summaryRequestId) return
    summary.value = summaryResponse
  } catch (error) {
    if (requestId !== summaryRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === summaryRequestId) isLoading.value = false
  }
}

function selectPeriod(period) {
  selectedPeriod.value = period
  loadSummary()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildSummaryCsvFileName(selectedPeriod.value), buildSummaryCsv(summary.value))
}
</script>

<template>
  <PayPeriodPickerPanelView @select="selectPeriod" />

  <section class="print-page-class-record mt-4 rounded-lg border border-line bg-surface print:mt-0 print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <div>
        <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
        <p v-if="asOfText" class="text-xs text-ink-muted">{{ asOfText }}</p>
      </div>
      <ReportActions :is-disabled="isActionsDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />
    <DataTable :columns="SUMMARY_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-employee="{ row }">
        <span class="block min-w-40 font-semibold">{{ row.employee }}</span>
        <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
      </template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
    </DataTable>
  </section>
</template>
