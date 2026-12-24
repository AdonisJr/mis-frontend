<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import GovernmentReportTable from '@/components/GovernmentReportTable.vue'
import GovernmentYearFilterBar from '@/components/GovernmentYearFilterBar.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import TabList from '@/components/TabList.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAlphalist } from '@/services/reportService.js'
import { findYearError } from '@/utils/accountingPeriodDisplay.js'
import {
  ALPHALIST_SCREEN_COLUMNS,
  buildAlphalistCsv,
  buildAlphalistCsvFileName,
  buildAlphalistRows,
  buildAlphalistTabs,
  findAlphalistSchedule,
} from '@/utils/alphalistLayout.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  AUDIT_NOTE,
  EMPLOYEE_ROWS_HIDDEN_NOTE,
  buildEmployerNotice,
  buildEmployerPrintItems,
  buildGovernmentYearParams,
  buildPrintItem,
  createGovernmentYearFilters,
  hasEmployeeRows,
} from '@/utils/governmentReportDisplay.js'

const REPORT_TITLE = 'Alphalist'
const EMPTY_TEXT = 'No employees in this schedule.'
const LOAD_FAILED_MESSAGE = 'Could not load the alphalist.'
const TAB_ID_PREFIX = 'alphalist'

const toast = useToast()

const filters = ref(createGovernmentYearFilters(toIsoDate(new Date())))
const alphalist = ref(null)
const selectedScheduleKey = ref('')
const isLoading = ref(false)
let alphalistRequestId = 0

const yearError = computed(() => findYearError(filters.value.year))
const tabs = computed(() =>
  (alphalist.value?.schedules ?? []).map((schedule) => ({ key: schedule.key, label: `${schedule.label} (${schedule.employee_count})` })),
)
const selectedSchedule = computed(() => findAlphalistSchedule(alphalist.value, selectedScheduleKey.value))
const tableRows = computed(() => buildAlphalistRows(selectedSchedule.value))
const employerNotice = computed(() => buildEmployerNotice(alphalist.value?.employer))
const isHiddenFromRole = computed(() => selectedSchedule.value !== null && !hasEmployeeRows(selectedSchedule.value))
const isPrintDisabled = computed(() => isLoading.value || selectedSchedule.value === null)
const panelId = computed(() => `${TAB_ID_PREFIX}-panel-${selectedScheduleKey.value}`)
const tabId = computed(() => `${TAB_ID_PREFIX}-tab-${selectedScheduleKey.value}`)
const printItems = computed(() => {
  if (alphalist.value === null) return []
  const scheduleLabel = buildAlphalistTabs(alphalist.value).find((tab) => tab.key === selectedScheduleKey.value)?.label
  return [
    buildPrintItem('Year', String(alphalist.value.year)),
    buildPrintItem('Schedule', scheduleLabel),
    buildPrintItem('Employees (all schedules)', String(alphalist.value.totals?.employee_count ?? '')),
    ...buildEmployerPrintItems(alphalist.value.employer, 'bir'),
  ]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadAlphalist() {
  const requestId = ++alphalistRequestId
  const yearParams = buildGovernmentYearParams(filters.value)
  if (yearParams === null) {
    alphalist.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const alphalistResponse = await fetchAlphalist(yearParams)
    if (requestId !== alphalistRequestId) return
    alphalist.value = alphalistResponse?.alphalist ?? null
    selectedScheduleKey.value = alphalist.value?.schedules?.[0]?.key ?? ''
  } catch (error) {
    if (requestId !== alphalistRequestId) return
    alphalist.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === alphalistRequestId) isLoading.value = false
  }
}

function changeYear(nextYearText) {
  filters.value = { ...filters.value, year: nextYearText }
  loadAlphalist()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(
    buildAlphalistCsvFileName(alphalist.value, selectedScheduleKey.value),
    buildAlphalistCsv(selectedSchedule.value),
  )
}

onMounted(loadAlphalist)
</script>

<template>
  <section class="print-page-statement rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <ReportActions :is-disabled="isPrintDisabled" :is-csv-disabled="isHiddenFromRole" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <GovernmentYearFilterBar id-prefix="alphalist-year" :year="filters.year" :year-error="yearError" @update:year="changeYear" />
    <div v-if="tabs.length > 0" class="overflow-x-auto print:hidden">
      <TabList v-model="selectedScheduleKey" :tabs="tabs" :id-prefix="TAB_ID_PREFIX" />
    </div>
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />

    <p v-if="employerNotice" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ employerNotice }}</p>
    <p v-if="alphalist && !isHiddenFromRole" class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ AUDIT_NOTE }}</p>
    <p v-if="isHiddenFromRole" class="border-b border-line px-4 py-2 text-sm text-ink-muted">{{ EMPLOYEE_ROWS_HIDDEN_NOTE }}</p>
    <div :id="panelId" role="tabpanel" :aria-labelledby="tabId">
      <GovernmentReportTable :columns="ALPHALIST_SCREEN_COLUMNS" :rows="tableRows" :is-loading="isLoading" :empty-text="EMPTY_TEXT" />
    </div>
  </section>
</template>
