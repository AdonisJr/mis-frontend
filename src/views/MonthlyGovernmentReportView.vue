<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import GovernmentReportTable from '@/components/GovernmentReportTable.vue'
import PayrollTieOutPanel from '@/components/PayrollTieOutPanel.vue'
import RemittanceDueFilterBar from '@/components/RemittanceDueFilterBar.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  fetchBir1601c,
  fetchLoanRemittance,
  fetchPagibigContributions,
  fetchPhilhealthRemittance,
  fetchSssContributionList,
} from '@/services/reportService.js'
import { findYearError } from '@/utils/accountingPeriodDisplay.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  AUDIT_NOTE,
  EMPLOYEE_ROWS_HIDDEN_NOTE,
  buildEmployerNotice,
  buildEmployerPrintItems,
  buildPayrollTieOutPanel,
  buildPrintItem,
  hasEmployeeRows,
} from '@/utils/governmentReportDisplay.js'
import { LOAN_AGENCY_OPTIONS } from '@/utils/loanRemittanceLayout.js'
import { findMonthlyReport } from '@/utils/monthlyReportCatalog.js'
import { buildRemittanceNote, createRemittanceFilters, formatRemittanceMonth } from '@/utils/remittanceDueDisplay.js'

const MONTHLY_REPORT_FETCHERS = Object.freeze({
  sss: fetchSssContributionList,
  philhealth: fetchPhilhealthRemittance,
  pagibig: fetchPagibigContributions,
  loans: fetchLoanRemittance,
  bir_1601c: fetchBir1601c,
})
const EMPTY_TEXT = 'No employees in this month.'
const AGENCY_ID = 'monthly-report-agency'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  reportKey: { type: String, required: true },
})

const toast = useToast()

const filters = ref({ ...createRemittanceFilters(toIsoDate(new Date())), agency: '' })
const report = ref(null)
const isLoading = ref(false)
let reportRequestId = 0

const reportConfig = computed(() => findMonthlyReport(props.reportKey))
const reportTitle = computed(() => reportConfig.value?.title ?? '')
const yearError = computed(() => findYearError(filters.value.year))
const tableRows = computed(() => reportConfig.value?.buildRows(report.value) ?? [])
const tieOutPanel = computed(() => buildPayrollTieOutPanel(report.value?.tie_out))
const employerNotice = computed(() => buildEmployerNotice(report.value?.employer))
const runNote = computed(() => buildRemittanceNote(report.value))
const isEmployeeReport = computed(() => reportConfig.value?.isEmployeeReport === true)
const isHiddenFromRole = computed(() => isEmployeeReport.value && report.value !== null && !hasEmployeeRows(report.value))
const isAuditNoteShown = computed(() => isEmployeeReport.value && hasEmployeeRows(report.value))
const isCsvDisabled = computed(() => isHiddenFromRole.value)
const isPrintDisabled = computed(() => isLoading.value || report.value === null)
const printItems = computed(() => {
  if (report.value === null) return []
  return [
    buildPrintItem('Month', formatRemittanceMonth(report.value.month)),
    buildPrintItem('Employees', String(report.value.employee_count ?? '')),
    ...buildEmployerPrintItems(report.value.employer, reportConfig.value.agencyKey),
  ]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReport() {
  const requestId = ++reportRequestId
  const reportParams = reportConfig.value?.buildParams(filters.value) ?? null
  if (reportParams === null) {
    report.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const reportResponse = await MONTHLY_REPORT_FETCHERS[props.reportKey](reportParams)
    if (requestId !== reportRequestId) return
    report.value = reportResponse?.[reportConfig.value.responseKey] ?? null
  } catch (error) {
    if (requestId !== reportRequestId) return
    report.value = null
    toastRequestError(error, `Could not load the ${reportTitle.value}.`)
  } finally {
    if (requestId === reportRequestId) isLoading.value = false
  }
}

function resetAndLoad() {
  report.value = null
  filters.value = { ...filters.value, agency: '' }
  loadReport()
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadReport()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(reportConfig.value.buildCsvFileName(report.value), reportConfig.value.buildCsv(report.value))
}

watch(() => props.reportKey, resetAndLoad, { immediate: true })
</script>

<template>
  <section class="print-page-statement rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ reportTitle }}</h2>
      <ReportActions :is-disabled="isPrintDisabled" :is-csv-disabled="isCsvDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <RemittanceDueFilterBar
      :month="filters.month"
      :year="filters.year"
      :year-error="yearError"
      @update:month="changeFilter('month', $event)"
      @update:year="changeFilter('year', $event)"
    >
      <div v-if="reportConfig?.hasAgencyFilter" class="sm:w-48">
        <label :for="AGENCY_ID" :class="LABEL_CLASS">Agency</label>
        <select :id="AGENCY_ID" :value="filters.agency" :class="INPUT_CLASS" @change="changeFilter('agency', $event.target.value)">
          <option v-for="agencyOption in LOAN_AGENCY_OPTIONS" :key="agencyOption.value" :value="agencyOption.value">
            {{ agencyOption.label }}
          </option>
        </select>
      </div>
    </RemittanceDueFilterBar>
    <ReportPrintHeader :title="reportTitle" :items="printItems" />

    <p v-if="employerNotice" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ employerNotice }}</p>
    <p v-if="runNote" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ runNote }}</p>
    <p v-if="isAuditNoteShown" class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ AUDIT_NOTE }}</p>
    <p v-if="isHiddenFromRole" class="border-b border-line px-4 py-2 text-sm text-ink-muted">{{ EMPLOYEE_ROWS_HIDDEN_NOTE }}</p>
    <GovernmentReportTable v-if="reportConfig" :columns="reportConfig.screenColumns" :rows="tableRows" :is-loading="isLoading" :empty-text="EMPTY_TEXT" />
    <PayrollTieOutPanel v-if="tieOutPanel" :panel="tieOutPanel" />
  </section>
</template>
