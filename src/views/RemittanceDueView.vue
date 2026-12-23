<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import RemittanceDueFilterBar from '@/components/RemittanceDueFilterBar.vue'
import RemittanceDueTable from '@/components/RemittanceDueTable.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchRemittanceDue } from '@/services/reportService.js'
import { findYearError } from '@/utils/accountingPeriodDisplay.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  buildRemittanceCsv,
  buildRemittanceCsvFileName,
  buildRemittanceNote,
  buildRemittanceParams,
  buildRemittancePrintItems,
  buildRemittanceRows,
  createRemittanceFilters,
} from '@/utils/remittanceDueDisplay.js'

const REPORT_TITLE = 'Remittance due'
const PAID_NOTE = 'Paid counts released disbursement vouchers whose lines are tagged with the agency and this month.'
const EMPTY_TEXT = 'Choose a month to see what is due.'
const LOAD_FAILED_MESSAGE = 'Could not load the remittance due.'

const filters = ref(createRemittanceFilters(toIsoDate(new Date())))
const remittanceDue = ref(null)
const isLoading = ref(false)
let remittanceRequestId = 0

const toast = useToast()

const yearError = computed(() => findYearError(filters.value.year))
const remittanceRows = computed(() => buildRemittanceRows(remittanceDue.value))
const remittanceNote = computed(() => buildRemittanceNote(remittanceDue.value))
const printItems = computed(() => buildRemittancePrintItems(remittanceDue.value))
const isActionsDisabled = computed(() => isLoading.value || remittanceDue.value === null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRemittanceDue() {
  const remittanceParams = buildRemittanceParams(filters.value)
  const requestId = ++remittanceRequestId
  if (remittanceParams === null) {
    remittanceDue.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const remittanceResponse = await fetchRemittanceDue(remittanceParams)
    if (requestId !== remittanceRequestId) return
    remittanceDue.value = remittanceResponse?.remittance_due ?? null
  } catch (error) {
    if (requestId !== remittanceRequestId) return
    remittanceDue.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === remittanceRequestId) isLoading.value = false
  }
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadRemittanceDue()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildRemittanceCsvFileName(remittanceDue.value), buildRemittanceCsv(remittanceDue.value))
}

onMounted(loadRemittanceDue)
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

    <p class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ PAID_NOTE }}</p>
    <p v-if="remittanceNote" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ remittanceNote }}</p>
    <RemittanceDueTable :rows="remittanceRows" :is-loading="isLoading" :empty-text="EMPTY_TEXT" />
  </section>
</template>
