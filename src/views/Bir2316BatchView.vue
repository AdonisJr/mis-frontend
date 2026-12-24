<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Download, Printer } from '@lucide/vue'
import Bir2316Sheet from '@/components/Bir2316Sheet.vue'
import GovernmentYearFilterBar from '@/components/GovernmentYearFilterBar.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchBir2316 } from '@/services/reportService.js'
import { buildYearQuery, findYearError, readYearQuery } from '@/utils/accountingPeriodDisplay.js'
import { buildBir2316BatchItems, buildBir2316Csv, buildBir2316CsvFileName } from '@/utils/bir2316Layout.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  AUDIT_NOTE,
  buildEmployerNotice,
  buildGovernmentYearParams,
  createGovernmentYearFilters,
} from '@/utils/governmentReportDisplay.js'

const REPORT_TITLE = 'BIR 2316 batch'
const LOAD_FAILED_MESSAGE = 'Could not load the BIR 2316 batch.'
const PDF_HINT = 'Choose "Save as PDF" as the printer to keep a PDF.'
const ITEM_SEPARATOR = ' · '
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const filters = ref(createGovernmentYearFilters(toIsoDate(new Date())))
const bir2316 = ref(null)
const isLoading = ref(false)
let reportRequestId = 0

const yearError = computed(() => findYearError(filters.value.year))
const employeeRows = computed(() => bir2316.value?.employees ?? [])
const employerNotice = computed(() => buildEmployerNotice(bir2316.value?.employer))
const batchItemsText = computed(() =>
  buildBir2316BatchItems(bir2316.value)
    .map((batchItem) => `${batchItem.label}: ${batchItem.text}`)
    .join(ITEM_SEPARATOR),
)
const isEmpty = computed(() => bir2316.value !== null && employeeRows.value.length === 0)
const isActionsDisabled = computed(() => isLoading.value || employeeRows.value.length === 0)
const emptyText = computed(() => `No employee has posted pay in ${filters.value.year}.`)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReport() {
  const requestId = ++reportRequestId
  const yearParams = buildGovernmentYearParams(filters.value)
  if (yearParams === null) {
    bir2316.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const reportResponse = await fetchBir2316(yearParams)
    if (requestId !== reportRequestId) return
    bir2316.value = reportResponse?.bir_2316 ?? null
  } catch (error) {
    if (requestId !== reportRequestId) return
    bir2316.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === reportRequestId) isLoading.value = false
  }
}

function changeYear(nextYearText) {
  filters.value = { ...filters.value, year: nextYearText }
  const yearParams = buildGovernmentYearParams(filters.value)
  if (yearParams !== null) router.replace({ query: buildYearQuery(yearParams.year) })
  loadReport()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildBir2316CsvFileName(bir2316.value), buildBir2316Csv(bir2316.value))
}

onMounted(() => {
  const queryYear = readYearQuery(route.query)
  if (queryYear !== null) filters.value = { ...filters.value, year: String(queryYear) }
  loadReport()
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <div>
        <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
        <p v-if="bir2316" class="text-xs text-ink-muted">{{ batchItemsText }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isActionsDisabled" @click="printReport">
          <Printer :size="16" aria-hidden="true" />
          Print or save as PDF
        </button>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isActionsDisabled" @click="downloadReportCsv">
          <Download :size="16" aria-hidden="true" />
          Download CSV
        </button>
      </div>
    </div>
    <GovernmentYearFilterBar id-prefix="bir-2316-batch" :year="filters.year" :year-error="yearError" @update:year="changeYear" />

    <div class="print:hidden">
      <p class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ PDF_HINT }}</p>
      <p v-if="employerNotice" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ employerNotice }}</p>
      <p v-if="employeeRows.length > 0" class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ AUDIT_NOTE }}</p>
      <p v-if="isEmpty" class="px-4 py-8 text-center text-sm text-ink-muted">{{ emptyText }}</p>
      <p v-else-if="isLoading" class="px-4 py-8 text-center text-sm text-ink-muted" role="status">Loading…</p>
    </div>
    <Bir2316Sheet
      v-for="employeeRow in employeeRows"
      :key="employeeRow.employee.id"
      :employee-row="employeeRow"
      :employer="bir2316.employer"
      :year="bir2316.year"
    />
  </section>
</template>
