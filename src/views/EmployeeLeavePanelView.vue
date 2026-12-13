<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { History, Plus, SlidersHorizontal } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import LeaveAdjustmentModalView from '@/views/LeaveAdjustmentModalView.vue'
import LeaveBalanceModalView from '@/views/LeaveBalanceModalView.vue'
import LeaveRequestFormModalView from '@/views/LeaveRequestFormModalView.vue'
import LeaveRequestModalView from '@/views/LeaveRequestModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchEmployeeLeaveBalances } from '@/services/leaveBalanceService.js'
import { fetchLeaveRequests } from '@/services/leaveRequestService.js'
import { fetchLeaveTypes } from '@/services/leaveTypeService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { LEAVE_BALANCE_COLUMNS, buildEmployeeBalanceRows } from '@/utils/leaveBalanceDisplay.js'
import { LEAVE_REQUEST_COLUMNS, buildLeaveEmployeeOptions, buildLeaveRequestRows } from '@/utils/leaveRequestDisplay.js'
import { canFileLeaveFor } from '@/utils/leaveRequestForm.js'
import { buildBalanceTypeOptions, buildLeaveTypeOptions } from '@/utils/leaveTypeDisplay.js'
import { listGenerateYearOptions } from '@/utils/payPeriodDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'

const PANEL_TITLE = 'Leave'
const BALANCES_TITLE = 'Balances'
const REQUESTS_TITLE = 'Requests'
const FILE_LEAVE_LABEL = 'File leave'
const ADJUST_BALANCE_LABEL = 'Adjust balance'
const HISTORY_LABEL = 'History'
const ADJUST_LABEL = 'Adjust'
const REVIEW_LABEL = 'Review'
const YEAR_LABEL = 'Year'
const YEAR_SELECT_ID = 'employee-leave-year'
const BALANCE_ROW_KEY = 'key'
const REQUEST_ROW_KEY = 'key'
const YEAR_TEXT_LENGTH = 4
const NUMBER_COLUMN_KEYS = Object.freeze(LEAVE_BALANCE_COLUMNS.slice(2).map((column) => column.key))
const AVAILABLE_KEY = 'available'
const BALANCE_COLUMNS = Object.freeze(LEAVE_BALANCE_COLUMNS.filter((column) => column.key !== 'employee'))
const REQUEST_COLUMNS = Object.freeze(LEAVE_REQUEST_COLUMNS.filter((column) => column.key !== 'employee'))
const EMPTY_BALANCES_TEXT = 'No leave balances for this year.'
const EMPTY_REQUESTS_TEXT = 'No leave requests yet.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const BALANCES_FAILED_MESSAGE = 'Could not load the leave balances.'
const REQUESTS_FAILED_MESSAGE = 'Could not load the leave requests.'
const TYPES_FAILED_MESSAGE = 'Could not load the leave types.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const props = defineProps({
  employee: { type: Object, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const todayIso = getManilaTodayIso(new Date())
const currentYear = Number(todayIso.slice(0, YEAR_TEXT_LENGTH))
const yearOptions = listGenerateYearOptions(currentYear)

const year = ref(String(currentYear))
const balanceResponse = ref(null)
const leaveRequests = ref([])
const requestPage = ref(FIRST_PAGE)
const pageMeta = ref(createEmptyPageMeta())
const leaveTypes = ref([])
const isBalancesLoading = ref(false)
const isRequestsLoading = ref(false)
const isFormOpen = ref(false)
const reviewingId = ref(null)
const viewingBalanceId = ref(null)
const adjustingRow = ref(null)
let balancesRequestId = 0
let requestsRequestId = 0

const toast = useToast()

const employeeId = computed(() => props.employee.id)
const employeeOptions = computed(() => buildLeaveEmployeeOptions([props.employee]))
const leaveTypeOptions = computed(() => buildLeaveTypeOptions(leaveTypes.value))
const balanceTypeOptions = computed(() => buildBalanceTypeOptions(leaveTypes.value))
const balanceRows = computed(() => buildEmployeeBalanceRows(balanceResponse.value))
const requestRows = computed(() => buildLeaveRequestRows(leaveRequests.value))
const canFileLeave = computed(() => canFileLeaveFor(props.employee, todayIso))
const isReviewOpen = computed(() => reviewingId.value !== null)
const isHistoryOpen = computed(() => viewingBalanceId.value !== null)
const isAdjustOpen = computed(() => adjustingRow.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadBalances() {
  const requestId = ++balancesRequestId
  isBalancesLoading.value = true
  try {
    const balancesResponse = await fetchEmployeeLeaveBalances(employeeId.value, Number(year.value))
    if (requestId !== balancesRequestId) return
    balanceResponse.value = balancesResponse
  } catch (error) {
    if (requestId !== balancesRequestId) return
    toastRequestError(error, BALANCES_FAILED_MESSAGE)
  } finally {
    if (requestId === balancesRequestId) isBalancesLoading.value = false
  }
}

async function loadRequests() {
  const requestId = ++requestsRequestId
  isRequestsLoading.value = true
  try {
    const listResponse = await fetchLeaveRequests({ employee_id: employeeId.value, page: requestPage.value })
    if (requestId !== requestsRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      requestPage.value = listResponse.meta.last_page
      loadRequests()
      return
    }
    leaveRequests.value = listResponse?.leave_requests ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== requestsRequestId) return
    toastRequestError(error, REQUESTS_FAILED_MESSAGE)
  } finally {
    if (requestId === requestsRequestId) isRequestsLoading.value = false
  }
}

async function loadLeaveTypes() {
  try {
    const typeResponse = await fetchLeaveTypes({ status: 'active' })
    leaveTypes.value = typeResponse?.leave_types ?? []
  } catch (error) {
    toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

function reloadAll() {
  loadBalances()
  loadRequests()
}

function changeYear(nextYear) {
  year.value = nextYear
  loadBalances()
}

function changeRequestPage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  requestPage.value = nextPage
  loadRequests()
}

function openAdjustFor(balanceRow) {
  adjustingRow.value = balanceRow
}

function openAdjustBalance() {
  adjustingRow.value = {
    balanceId: null,
    employeeId: employeeId.value,
    employeeName: formatEmployeeName(props.employee),
    employeeNo: props.employee.employee_no,
    leaveTypeId: null,
    year: Number(year.value),
    type: '',
  }
}

function handleSaved() {
  isFormOpen.value = false
  reloadAll()
}

function handleAdjusted() {
  adjustingRow.value = null
  reloadAll()
}

watch(employeeId, reloadAll)
onMounted(() => {
  loadLeaveTypes()
  reloadAll()
})
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <div class="flex flex-wrap items-center gap-2">
        <button v-if="!isReadOnly" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="openAdjustBalance">
          <SlidersHorizontal :size="16" aria-hidden="true" />
          {{ ADJUST_BALANCE_LABEL }}
        </button>
        <button v-if="canFileLeave" type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
          <Plus :size="16" aria-hidden="true" />
          {{ FILE_LEAVE_LABEL }}
        </button>
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <h3 class="text-sm font-bold text-ink">{{ BALANCES_TITLE }}</h3>
      <div class="flex items-center gap-2">
        <label :for="YEAR_SELECT_ID" class="text-sm font-semibold text-ink">{{ YEAR_LABEL }}</label>
        <select
          :id="YEAR_SELECT_ID"
          :value="year"
          :class="INPUT_CLASS"
          :disabled="isBalancesLoading"
          @change="changeYear($event.target.value)"
        >
          <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
        </select>
      </div>
    </div>
    <DataTable
      :columns="BALANCE_COLUMNS"
      :rows="balanceRows"
      :row-key="BALANCE_ROW_KEY"
      :empty-text="EMPTY_BALANCES_TEXT"
      :is-loading="isBalancesLoading"
    >
      <template #cell-type="{ value }"><span class="font-semibold">{{ value }}</span></template>
      <template v-for="numberKey in NUMBER_COLUMN_KEYS" :key="numberKey" #[`cell-${numberKey}`]="{ row, value }">
        <span :class="numberKey === AVAILABLE_KEY && row.isAvailableNegative ? 'text-danger' : ''" class="whitespace-nowrap tabular-nums">
          {{ value }}
        </span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end gap-2">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`History of ${row.type}`"
            @click="viewingBalanceId = row.balanceId"
          >
            <History :size="16" aria-hidden="true" />
            <span class="hidden sm:inline">{{ HISTORY_LABEL }}</span>
          </button>
          <button
            v-if="!isReadOnly"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`Adjust the ${row.type} balance`"
            @click="openAdjustFor(row)"
          >
            <SlidersHorizontal :size="16" aria-hidden="true" />
            <span class="hidden sm:inline">{{ ADJUST_LABEL }}</span>
          </button>
        </div>
      </template>
    </DataTable>

    <div class="border-t border-line px-4 py-3">
      <h3 class="text-sm font-bold text-ink">{{ REQUESTS_TITLE }}</h3>
    </div>
    <DataTable
      :columns="REQUEST_COLUMNS"
      :rows="requestRows"
      :row-key="REQUEST_ROW_KEY"
      :empty-text="EMPTY_REQUESTS_TEXT"
      :is-loading="isRequestsLoading"
    >
      <template #cell-dates="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-days="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`Review the ${row.type} request`"
            @click="reviewingId = row.id"
          >
            {{ REVIEW_LABEL }}
          </button>
        </div>
      </template>
    </DataTable>
    <TablePagination
      v-if="pageMeta.total > 0"
      :current-page="pageMeta.current_page"
      :last-page="pageMeta.last_page"
      :per-page="pageMeta.per_page"
      :total="pageMeta.total"
      :is-disabled="isRequestsLoading"
      @change-page="changeRequestPage"
    />

    <LeaveRequestFormModalView
      :is-open="isFormOpen"
      :employee-id="employeeId"
      :employee-options="employeeOptions"
      :leave-type-options="leaveTypeOptions"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />
    <LeaveRequestModalView :is-open="isReviewOpen" :request-id="reviewingId" @close="reviewingId = null" @changed="reloadAll" />
    <LeaveBalanceModalView :is-open="isHistoryOpen" :balance-id="viewingBalanceId" @close="viewingBalanceId = null" />
    <LeaveAdjustmentModalView
      :is-open="isAdjustOpen"
      :balance-row="adjustingRow"
      :leave-type-options="balanceTypeOptions"
      :year-options="yearOptions"
      @close="adjustingRow = null"
      @saved="handleAdjusted"
    />
  </div>
</template>
