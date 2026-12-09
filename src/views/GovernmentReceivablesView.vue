<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import ArAgingTieOutPanel from '@/components/ArAgingTieOutPanel.vue'
import DataTable from '@/components/DataTable.vue'
import GovernmentReceivablesFilterBar from '@/components/GovernmentReceivablesFilterBar.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { fetchGovernmentPrograms } from '@/services/governmentClaimService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchGovernmentReceivables } from '@/services/reportService.js'
import { fetchSchoolYears } from '@/services/schoolYearService.js'
import { buildCsvFileName, downloadCsvFile } from '@/utils/csvExport.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { listProgramOptions } from '@/utils/governmentClaimDisplay.js'
import {
  GOVERNMENT_AGING_BUCKET_KEYS,
  GOVERNMENT_AGING_COLUMNS,
  RECEIVABLES_TOTAL_COLUMNS,
  RECEIVABLES_TOTAL_KEYS,
  buildClaimDetailLink,
  buildGovernmentAgingFooter,
  buildGovernmentAgingRows,
  buildGovernmentReceivablesCsv,
  buildGovernmentReceivablesParams,
  buildGovernmentTieOutPanel,
  buildReceivablesTotalRows,
  buildReceivablesTotalsFooter,
  createGovernmentReceivablesFilters,
} from '@/utils/governmentReceivablesDisplay.js'
import { buildPrintItem, findAsOfError, findOptionLabel } from '@/utils/reportDisplay.js'

const REPORT_TITLE = 'Government receivables'
const REPORT_SLUG = 'government-receivables'
const ROW_KEY = 'key'
const TOTALS_TITLE = 'Totals by school year and program'
const AGING_TITLE = 'Aging of open claims'
const TOTALS_EMPTY_TEXT = 'No government receivables on this date.'
const AGING_EMPTY_TEXT = 'No open claim lines on this date.'
const LOAD_FAILED_MESSAGE = 'Could not load the government receivables report.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the filter options.'
const GL_BALANCE_LABEL = 'GL Receivable – Government'
const DIFFERENCE_KEY = 'claim_difference_total'
const AGING_TOTAL_KEY = 'total'
const AGING_AMOUNT_KEYS = [...GOVERNMENT_AGING_BUCKET_KEYS, AGING_TOTAL_KEY]
const AMOUNT_CELL_CLASS = 'block text-right tabular-nums'
const FOOTER_CLASS = 'grid grid-cols-2 gap-3 border-t border-line px-4 py-3 text-sm tabular-nums sm:grid-cols-3 lg:grid-cols-4'
const TERM_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
const LINK_CLASS =
  'rounded-md font-mono text-xs font-semibold tabular-nums text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const TOTAL_AMOUNT_COLUMNS = RECEIVABLES_TOTAL_COLUMNS.filter((column) => RECEIVABLES_TOTAL_KEYS.includes(column.key))
const AGING_FOOTER_COLUMNS = GOVERNMENT_AGING_COLUMNS.filter((column) => AGING_AMOUNT_KEYS.includes(column.key))

const filters = ref(createGovernmentReceivablesFilters(toIsoDate(new Date())))
const report = ref(null)
const schoolYears = ref([])
const programs = ref([])
const isLoading = ref(false)
let reportRequestId = 0

const toast = useToast()

const asOfError = computed(() => findAsOfError(filters.value.asOf))
const filterPrograms = computed(() => listProgramOptions(programs.value, false))
const totalRows = computed(() => buildReceivablesTotalRows(report.value))
const totalsFooter = computed(() => buildReceivablesTotalsFooter(report.value))
const agingRows = computed(() => buildGovernmentAgingRows(report.value))
const agingFooter = computed(() => buildGovernmentAgingFooter(report.value))
const tieOutPanel = computed(() => buildGovernmentTieOutPanel(report.value?.tie_out))
const isActionsDisabled = computed(() => isLoading.value || report.value === null)
const printItems = computed(() => [
  buildPrintItem('As of', formatDisplayDate(filters.value.asOf)),
  buildPrintItem('School year', findOptionLabel(schoolYears.value, filters.value.schoolYearId)),
  buildPrintItem('Program', findOptionLabel(programs.value, filters.value.programId)),
])

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReport() {
  const reportParams = buildGovernmentReceivablesParams(filters.value)
  const requestId = ++reportRequestId
  if (!reportParams) {
    report.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const reportResponse = await fetchGovernmentReceivables(reportParams)
    if (requestId !== reportRequestId) return
    report.value = reportResponse?.government_receivables ?? null
  } catch (error) {
    if (requestId !== reportRequestId) return
    report.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === reportRequestId) isLoading.value = false
  }
}

async function loadOptions() {
  try {
    const [schoolYearResponse, programResponse] = await Promise.all([fetchSchoolYears(), fetchGovernmentPrograms()])
    schoolYears.value = schoolYearResponse?.school_years ?? []
    programs.value = programResponse?.government_programs ?? []
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadReport()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildCsvFileName(REPORT_SLUG, filters.value.asOf), buildGovernmentReceivablesCsv(report.value))
}

onMounted(() => {
  loadOptions()
  loadReport()
})
</script>

<template>
  <section class="print-page-class-record rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <ReportActions :is-disabled="isActionsDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <GovernmentReceivablesFilterBar
      :as-of="filters.asOf"
      :school-year-id="filters.schoolYearId"
      :program-id="filters.programId"
      :school-years="schoolYears"
      :programs="filterPrograms"
      :as-of-error="asOfError"
      @update:as-of="changeFilter('asOf', $event)"
      @update:school-year-id="changeFilter('schoolYearId', $event)"
      @update:program-id="changeFilter('programId', $event)"
    />
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />

    <h3 class="border-b border-line px-4 py-2.5 text-sm font-bold text-ink">{{ TOTALS_TITLE }}</h3>
    <DataTable
      :columns="RECEIVABLES_TOTAL_COLUMNS"
      :rows="totalRows"
      :row-key="ROW_KEY"
      :empty-text="TOTALS_EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template v-for="totalColumn in TOTAL_AMOUNT_COLUMNS" :key="totalColumn.key" #[`cell-${totalColumn.key}`]="{ row }">
        <span :class="[AMOUNT_CELL_CLASS, totalColumn.key === DIFFERENCE_KEY && row.isDifferenceNegative ? 'text-danger' : '']">
          {{ row[totalColumn.key] }}
        </span>
      </template>
    </DataTable>
    <dl v-if="report" :class="FOOTER_CLASS">
      <div v-for="totalColumn in TOTAL_AMOUNT_COLUMNS" :key="totalColumn.key">
        <dt :class="TERM_CLASS">{{ totalColumn.label }}</dt>
        <dd class="font-bold" :class="totalColumn.key === DIFFERENCE_KEY && totalsFooter.isDifferenceNegative ? 'text-danger' : 'text-ink'">
          {{ totalsFooter[totalColumn.key] }}
        </dd>
      </div>
    </dl>

    <h3 class="border-y border-line px-4 py-2.5 text-sm font-bold text-ink">{{ AGING_TITLE }}</h3>
    <DataTable
      :columns="GOVERNMENT_AGING_COLUMNS"
      :rows="agingRows"
      :row-key="ROW_KEY"
      :empty-text="AGING_EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template #cell-claim_number="{ row }">
        <RouterLink :to="buildClaimDetailLink(row)" :class="LINK_CLASS">{{ row.claim_number }}</RouterLink>
      </template>
      <template v-for="amountKey in AGING_AMOUNT_KEYS" :key="amountKey" #[`cell-${amountKey}`]="{ row }">
        <span :class="AMOUNT_CELL_CLASS">{{ row[amountKey] }}</span>
      </template>
    </DataTable>
    <dl v-if="report" :class="FOOTER_CLASS">
      <div v-for="agingColumn in AGING_FOOTER_COLUMNS" :key="agingColumn.key">
        <dt :class="TERM_CLASS">{{ agingColumn.label }}</dt>
        <dd class="font-bold text-ink">{{ agingFooter[agingColumn.key] }}</dd>
      </div>
    </dl>

    <ArAgingTieOutPanel v-if="tieOutPanel" :tie-out="tieOutPanel" :gl-balance-label="GL_BALANCE_LABEL" />
  </section>
</template>
