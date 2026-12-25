<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import BenefitReportFilterBar from '@/components/BenefitReportFilterBar.vue'
import GovernmentReportTable from '@/components/GovernmentReportTable.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { fetchBenefitPlans } from '@/services/benefitPlanService.js'
import { fetchEnrollmentReport } from '@/services/benefitReportService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { buildPlanOptions } from '@/utils/benefitPlanDisplay.js'
import { buildRateSummaryText, buildShareSplitText } from '@/utils/benefitPremiumDisplay.js'
import {
  ENROLLMENT_REPORT_COLUMNS,
  buildEnrollmentReportCsv,
  buildEnrollmentReportCsvFileName,
  buildEnrollmentReportParams,
  buildEnrollmentReportPrintItems,
  buildEnrollmentReportRows,
  createEnrollmentReportFilters,
} from '@/utils/benefitReportDisplay.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { findAsOfError } from '@/utils/reportDisplay.js'

const REPORT_TITLE = 'Benefit enrollment list'
const FILTER_ID_PREFIX = 'benefit-enrollment-report'
const CHOOSE_PLAN_TEXT = 'Choose a plan to see its enrollees.'
const NO_ENROLLEES_TEXT = 'No enrollees on this date.'
const PLANS_FAILED_MESSAGE = 'Could not load the benefit plans.'
const LOAD_FAILED_MESSAGE = 'Could not load the enrollment list.'

const route = useRoute()
const toast = useToast()

const filters = ref(createEnrollmentReportFilters(getManilaTodayIso(new Date()), route.query.benefit_plan_id))
const plans = ref([])
const report = ref(null)
const isLoading = ref(false)
let reportRequestId = 0

const planOptions = computed(() => buildPlanOptions(plans.value))
const asOfError = computed(() => findAsOfError(filters.value.as_of))
const reportRows = computed(() => buildEnrollmentReportRows(report.value))
const printItems = computed(() => buildEnrollmentReportPrintItems(report.value))
const emptyText = computed(() => (report.value === null ? CHOOSE_PLAN_TEXT : NO_ENROLLEES_TEXT))
const rateText = computed(() => {
  if (report.value === null) return ''
  return [buildRateSummaryText(report.value.rate), buildShareSplitText(report.value.rate)].filter(Boolean).join(' · ')
})
const isActionsDisabled = computed(() => isLoading.value || report.value === null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPlans() {
  try {
    const planResponse = await fetchBenefitPlans({})
    plans.value = planResponse?.benefit_plans ?? []
  } catch (error) {
    toastRequestError(error, PLANS_FAILED_MESSAGE)
  }
}

async function loadReport() {
  const reportParams = buildEnrollmentReportParams(filters.value)
  const requestId = ++reportRequestId
  report.value = null
  isLoading.value = reportParams !== null
  if (reportParams === null) return
  try {
    const reportResponse = await fetchEnrollmentReport(reportParams)
    if (requestId !== reportRequestId) return
    report.value = reportResponse?.benefit_enrollment_report ?? null
  } catch (error) {
    if (requestId !== reportRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === reportRequestId) isLoading.value = false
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
  downloadCsvFile(buildEnrollmentReportCsvFileName(report.value), buildEnrollmentReportCsv(report.value))
}

onMounted(() => {
  loadPlans()
  loadReport()
})
</script>

<template>
  <section class="print-page-statement rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <ReportActions :is-disabled="isActionsDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <BenefitReportFilterBar
      :plan-options="planOptions"
      :plan-id="filters.benefit_plan_id"
      :as-of="filters.as_of"
      :as-of-error="asOfError"
      :id-prefix="FILTER_ID_PREFIX"
      @update:plan-id="changeFilter('benefit_plan_id', $event)"
      @update:as-of="changeFilter('as_of', $event)"
    />
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />

    <p v-if="rateText" class="border-b border-line px-4 py-2 text-xs text-ink-muted print:hidden">{{ rateText }}</p>
    <GovernmentReportTable
      :columns="ENROLLMENT_REPORT_COLUMNS"
      :rows="reportRows"
      :is-loading="isLoading"
      :empty-text="emptyText"
    />
  </section>
</template>
