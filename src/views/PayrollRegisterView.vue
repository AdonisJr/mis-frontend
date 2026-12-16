<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import PayrollRegisterTable from '@/components/PayrollRegisterTable.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { PAYROLL_RUNS_ROUTE_NAME, PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayrollRegister } from '@/services/payrollRunService.js'
import { downloadCsvFile } from '@/utils/csvExport.js'
import {
  buildDepartmentColumns,
  buildRegisterColumns,
  buildRegisterCsv,
  buildRegisterCsvFileName,
  buildRegisterPrintItems,
  buildRegisterRows,
} from '@/utils/payrollRegisterDisplay.js'
import { buildDepartmentTotalRows, buildGrandTotalRow } from '@/utils/payrollTotals.js'
import { toRecordId } from '@/utils/sectionForm.js'

const HTTP_NOT_FOUND = 404
const REPORT_TITLE = 'Payroll register'
const NOT_FOUND_TEXT = 'This payroll run does not exist.'
const BACK_LABEL = 'Back to payroll run'
const RUNS_LABEL = 'Back to payroll runs'
const EMPTY_TEXT = 'No employees in this payroll register.'
const DEPARTMENT_TITLE = 'Totals by department'
const LOAD_FAILED_MESSAGE = 'Could not load the payroll register.'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const route = useRoute()
const toast = useToast()

const register = ref(null)
const isLoading = ref(false)
const isNotFound = ref(false)
let registerRequestId = 0

const runId = computed(() => toRecordId(route.params.runId))
const columns = computed(() => buildRegisterColumns(register.value))
const rows = computed(() => buildRegisterRows(register.value))
const totalRow = computed(() => buildGrandTotalRow(register.value))
const departmentColumns = computed(() => buildDepartmentColumns(register.value))
const departmentRows = computed(() => buildDepartmentTotalRows(register.value))
const printItems = computed(() => buildRegisterPrintItems(register.value))
const isActionsDisabled = computed(() => isLoading.value || rows.value.length === 0)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRegister() {
  const requestId = ++registerRequestId
  register.value = null
  isNotFound.value = false
  if (runId.value === null) {
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    const registerResponse = await fetchPayrollRegister(runId.value)
    if (requestId !== registerRequestId) return
    register.value = registerResponse?.payroll_register ?? null
  } catch (error) {
    if (requestId !== registerRequestId) return
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === registerRequestId) isLoading.value = false
  }
}

function printRegister() {
  window.print()
}

function downloadRegisterCsv() {
  downloadCsvFile(buildRegisterCsvFileName(register.value), buildRegisterCsv(register.value))
}

watch(runId, loadRegister, { immediate: true })
</script>

<template>
  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: PAYROLL_RUNS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">{{ RUNS_LABEL }}</RouterLink>
  </section>

  <div v-else class="print-page-class-record space-y-4 print:space-y-2">
    <RouterLink :to="{ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(runId) } }" :class="LINK_CLASS" class="inline-block print:hidden">
      {{ BACK_LABEL }}
    </RouterLink>

    <section class="rounded-lg border border-line bg-surface print:border-0">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
        <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
        <ReportActions :is-disabled="isActionsDisabled" @print="printRegister" @download-csv="downloadRegisterCsv" />
      </div>
      <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />
      <PayrollRegisterTable :columns="columns" :rows="rows" :total-row="totalRow" :empty-text="EMPTY_TEXT" :is-loading="isLoading" />
    </section>

    <section v-if="departmentRows.length > 0" class="rounded-lg border border-line bg-surface print:border-0">
      <div class="border-b border-line px-4 py-3 print:px-0"><h2 class="text-sm font-bold text-ink">{{ DEPARTMENT_TITLE }}</h2></div>
      <PayrollRegisterTable :columns="departmentColumns" :rows="departmentRows" />
    </section>
  </div>
</template>
