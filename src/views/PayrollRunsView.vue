<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import PayrollRunFilterBar from '@/components/PayrollRunFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayrollRuns } from '@/services/payrollRunService.js'
import PayrollRunFormModalView from '@/views/PayrollRunFormModalView.vue'
import { PAYROLL_RUN_COLUMNS, buildPayrollRunRows } from '@/utils/payrollRunDisplay.js'
import { applyPayrollRunFilterChange, buildPayrollRunParams, createPayrollRunFilters } from '@/utils/payrollRunSearch.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const SECTION_TITLE = 'Payroll runs'
const NEW_RUN_LABEL = 'New run'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No payroll runs match these filters.'
const LOAD_FAILED_MESSAGE = 'Could not load the payroll runs.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'font-mono font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const router = useRouter()
const toast = useToast()

const payrollRuns = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createPayrollRunFilters())
const isListLoading = ref(false)
const isFormOpen = ref(false)
let listRequestId = 0

const rows = computed(() => buildPayrollRunRows(payrollRuns.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPayrollRuns() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchPayrollRuns(buildPayrollRunParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadPayrollRuns()
      return
    }
    payrollRuns.value = listResponse?.payroll_runs ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function changeFilter(filterChange) {
  filters.value = applyPayrollRunFilterChange(filters.value, filterChange)
  loadPayrollRuns()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadPayrollRuns()
}

function openCreatedRun(createdRun) {
  isFormOpen.value = false
  if (!createdRun) return loadPayrollRuns()
  router.push({ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(createdRun.id) } })
}

onMounted(loadPayrollRuns)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        {{ NEW_RUN_LABEL }}
      </button>
    </div>
    <PayrollRunFilterBar
      :status="filters.status"
      :type="filters.type"
      :purpose="filters.purpose"
      :date-from="filters.dateFrom"
      :date-to="filters.dateTo"
      @update:filter="changeFilter"
    />
    <DataTable :columns="PAYROLL_RUN_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-number="{ row }">
        <RouterLink
          :to="{ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(row.id) } }"
          :class="LINK_CLASS"
          :aria-label="`Open payroll run ${row.numberText}`"
        >
          {{ row.numberText }}
        </RouterLink>
      </template>
      <template #cell-type="{ row }">{{ row.typeText }}</template>
      <template #cell-pay_date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.payDateText }}</span></template>
      <template #cell-prepared_by="{ row }">{{ row.preparedByName }}</template>
      <template #cell-period="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.periodText }}</span></template>
      <template #cell-employee_count="{ row }"><span class="tabular-nums">{{ row.employeeCountText }}</span></template>
      <template #cell-net_pay="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.netPayText }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
    </DataTable>
    <TablePagination
      v-if="pageMeta.total > 0"
      :current-page="pageMeta.current_page"
      :last-page="pageMeta.last_page"
      :per-page="pageMeta.per_page"
      :total="pageMeta.total"
      :is-disabled="isListLoading"
      @change-page="changePage"
    />
  </section>

  <PayrollRunFormModalView :is-open="isFormOpen" @close="isFormOpen = false" @saved="openCreatedRun" />
</template>
