<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Download, Printer } from '@lucide/vue'
import Bir2316Sheet from '@/components/Bir2316Sheet.vue'
import GovernmentYearFilterBar from '@/components/GovernmentYearFilterBar.vue'
import { BIR_2316_BATCH_ROUTE_NAME } from '@/routeNames.js'
import { fetchAllHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchBir2316 } from '@/services/reportService.js'
import { buildYearQuery, findYearError } from '@/utils/accountingPeriodDisplay.js'
import { buildBir2316Csv, buildBir2316CsvFileName } from '@/utils/bir2316Layout.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  AUDIT_NOTE,
  FILING_EMPLOYEE_STATUSES,
  buildEmployerNotice,
  buildGovernmentYearParams,
  createGovernmentYearFilters,
  mergeFilingEmployees,
} from '@/utils/governmentReportDisplay.js'
import { buildEmployeeOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const REPORT_TITLE = 'BIR 2316'
const EMPLOYEE_ID = 'bir-2316-employee'
const EMPTY_PICK_TEXT = 'Choose an employee to see the certificate.'
const LOAD_FAILED_MESSAGE = 'Could not load the BIR 2316.'
const EMPLOYEES_FAILED_MESSAGE = 'Could not load the employees.'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const toast = useToast()

const filters = ref(createGovernmentYearFilters(toIsoDate(new Date())))
const employees = ref([])
const bir2316 = ref(null)
const isLoading = ref(false)
let reportRequestId = 0

const yearError = computed(() => findYearError(filters.value.year))
const employeeRow = computed(() => bir2316.value?.employees?.[0] ?? null)
const employerNotice = computed(() => buildEmployerNotice(bir2316.value?.employer))
const isEmpty = computed(() => bir2316.value !== null && employeeRow.value === null)
const isActionsDisabled = computed(() => isLoading.value || employeeRow.value === null)
const batchLabel = computed(() => `Open batch for ${filters.value.year}`)
const batchRoute = computed(() => ({ name: BIR_2316_BATCH_ROUTE_NAME, query: buildYearQuery(filters.value.year) }))
const emptyText = computed(() => `This employee has no posted pay in ${filters.value.year}.`)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEmployees() {
  try {
    const employeeResponses = await Promise.all(FILING_EMPLOYEE_STATUSES.map((status) => fetchAllHrEmployees({ status })))
    employees.value = mergeFilingEmployees(employeeResponses)
  } catch (error) {
    toastRequestError(error, EMPLOYEES_FAILED_MESSAGE)
  }
}

async function loadReport() {
  const requestId = ++reportRequestId
  const yearParams = buildGovernmentYearParams(filters.value)
  const employeeId = toRecordId(filters.value.employeeId)
  if (yearParams === null || employeeId === null) {
    bir2316.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const reportResponse = await fetchBir2316({ ...yearParams, employee_ids: [employeeId] })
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

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadReport()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildBir2316CsvFileName(bir2316.value), buildBir2316Csv(bir2316.value))
}

onMounted(loadEmployees)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isActionsDisabled" @click="printReport">
          <Printer :size="16" aria-hidden="true" />
          Print
        </button>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isActionsDisabled" @click="downloadReportCsv">
          <Download :size="16" aria-hidden="true" />
          Download CSV
        </button>
        <RouterLink v-if="!yearError" :to="batchRoute" :class="LINK_CLASS">{{ batchLabel }}</RouterLink>
      </div>
    </div>
    <GovernmentYearFilterBar
      id-prefix="bir-2316"
      :year="filters.year"
      :year-error="yearError"
      @update:year="changeFilter('year', $event)"
    >
      <div class="sm:w-80">
        <label :for="EMPLOYEE_ID" :class="LABEL_CLASS">Employee</label>
        <select :id="EMPLOYEE_ID" :value="filters.employeeId" :class="INPUT_CLASS" @change="changeFilter('employeeId', $event.target.value)">
          <option value="">Choose an employee</option>
          <option v-for="employee in employees" :key="employee.id" :value="String(employee.id)">
            {{ buildEmployeeOptionLabel(employee) }}
          </option>
        </select>
      </div>
    </GovernmentYearFilterBar>

    <div class="print:hidden">
      <p v-if="employerNotice" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ employerNotice }}</p>
      <p v-if="employeeRow" class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ AUDIT_NOTE }}</p>
      <p v-if="isEmpty" class="px-4 py-8 text-center text-sm text-ink-muted">{{ emptyText }}</p>
      <p v-else-if="bir2316 === null && !isLoading" class="px-4 py-8 text-center text-sm text-ink-muted">{{ EMPTY_PICK_TEXT }}</p>
    </div>
    <Bir2316Sheet v-if="employeeRow" :employee-row="employeeRow" :employer="bir2316.employer" :year="bir2316.year" />
  </section>
</template>
