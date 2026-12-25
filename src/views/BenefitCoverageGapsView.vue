<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import BenefitReportFilterBar from '@/components/BenefitReportFilterBar.vue'
import DataTable from '@/components/DataTable.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { fetchBenefitPlans } from '@/services/benefitPlanService.js'
import { fetchCoverageGaps } from '@/services/benefitReportService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { buildPlanOptions, formatEligibilityText } from '@/utils/benefitPlanDisplay.js'
import {
  COVERAGE_GAP_COLUMNS,
  buildCoverageGapCsv,
  buildCoverageGapCsvFileName,
  buildCoverageGapParams,
  buildCoverageGapPrintItems,
  buildCoverageGapRows,
} from '@/utils/benefitReportDisplay.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { toIdText } from '@/utils/sectionForm.js'

const REPORT_TITLE = 'Eligible without coverage'
const FILTER_ID_PREFIX = 'benefit-coverage-gaps'
const ROW_KEY = 'key'
const CHOOSE_PLAN_TEXT = 'Choose a plan to see who has no coverage.'
const ALL_COVERED_TEXT = 'Every eligible employee is covered.'
const PLANS_FAILED_MESSAGE = 'Could not load the benefit plans.'
const LOAD_FAILED_MESSAGE = 'Could not load the coverage gaps.'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const route = useRoute()
const toast = useToast()

const planId = ref(toIdText(route.query.benefit_plan_id))
const plans = ref([])
const gaps = ref(null)
const isLoading = ref(false)
let gapsRequestId = 0

const planOptions = computed(() => buildPlanOptions(plans.value))
const gapRows = computed(() => buildCoverageGapRows(gaps.value))
const printItems = computed(() => buildCoverageGapPrintItems(gaps.value))
const emptyText = computed(() => (gaps.value === null ? CHOOSE_PLAN_TEXT : ALL_COVERED_TEXT))
const isActionsDisabled = computed(() => isLoading.value || gaps.value === null)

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

async function loadGaps() {
  const gapParams = buildCoverageGapParams(planId.value)
  const requestId = ++gapsRequestId
  gaps.value = null
  isLoading.value = gapParams !== null
  if (gapParams === null) return
  try {
    const gapResponse = await fetchCoverageGaps(gapParams)
    if (requestId !== gapsRequestId) return
    gaps.value = gapResponse?.benefit_coverage_gaps ?? null
  } catch (error) {
    if (requestId !== gapsRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === gapsRequestId) isLoading.value = false
  }
}

function changePlan(nextPlanId) {
  planId.value = nextPlanId
  loadGaps()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildCoverageGapCsvFileName(gaps.value), buildCoverageGapCsv(gaps.value))
}

onMounted(() => {
  loadPlans()
  loadGaps()
})
</script>

<template>
  <section class="print-page-statement rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <ReportActions :is-disabled="isActionsDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <BenefitReportFilterBar :plan-options="planOptions" :plan-id="planId" :id-prefix="FILTER_ID_PREFIX" @update:plan-id="changePlan" />
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />

    <p v-if="gaps" class="border-b border-line px-4 py-2 text-xs text-ink-muted print:hidden">
      {{ formatEligibilityText(gaps.benefit_plan) }}
    </p>
    <DataTable :columns="COVERAGE_GAP_COLUMNS" :rows="gapRows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
      <template #cell-employee="{ row }"><RouterLink :to="row.to" :class="LINK_CLASS">{{ row.employee }}</RouterLink></template>
    </DataTable>
    <p v-if="gaps" class="border-t border-line px-4 py-2 text-sm text-ink">
      {{ gaps.totals.employee_count }} eligible employees without coverage
    </p>
  </section>
</template>
