<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { History, SlidersHorizontal } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import LeaveBalanceFilterBar from '@/components/LeaveBalanceFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import LeaveAdjustmentModalView from '@/views/LeaveAdjustmentModalView.vue'
import LeaveBalanceModalView from '@/views/LeaveBalanceModalView.vue'
import LeaveCarryOverModalView from '@/views/LeaveCarryOverModalView.vue'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchLeaveBalances } from '@/services/leaveBalanceService.js'
import { fetchLeaveTypes } from '@/services/leaveTypeService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { LEAVE_BALANCE_COLUMNS, buildLeaveBalanceRows } from '@/utils/leaveBalanceDisplay.js'
import { applyLeaveFilterChange, buildLeaveBalanceParams, createLeaveBalanceFilters } from '@/utils/leaveSearch.js'
import { buildBalanceTypeOptions } from '@/utils/leaveTypeDisplay.js'
import { listGenerateYearOptions } from '@/utils/payPeriodDisplay.js'
import { applyPageChange, isPageBeyondLast, normalizeSearchText } from '@/utils/studentSearch.js'

const SECTION_TITLE = 'Leave balances'
const CARRY_OVER_LABEL = 'Run carry-over'
const HISTORY_LABEL = 'History'
const ADJUST_LABEL = 'Adjust'
const ROW_KEY = 'key'
const SEARCH_KEY = 'search'
const SEARCH_DEBOUNCE_MS = 300
const YEAR_TEXT_LENGTH = 4
const EMPTY_TEXT = 'No employees match these filters.'
const LOAD_FAILED_MESSAGE = 'Could not load the leave balances.'
const TYPES_FAILED_MESSAGE = 'Could not load the leave types.'
const DEPARTMENTS_FAILED_MESSAGE = 'Could not load the departments.'
const NUMBER_COLUMN_KEYS = Object.freeze(LEAVE_BALANCE_COLUMNS.slice(2).map((column) => column.key))
const AVAILABLE_KEY = 'available'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const currentYear = Number(getManilaTodayIso(new Date()).slice(0, YEAR_TEXT_LENGTH))
const yearOptions = listGenerateYearOptions(currentYear)

const balanceResponse = ref(null)
const leaveTypeOptions = ref([])
const departmentOptions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createLeaveBalanceFilters(String(currentYear)))
const searchInput = ref('')
const isListLoading = ref(false)
const viewingBalanceId = ref(null)
const adjustingRow = ref(null)
const isCarryOverOpen = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const rows = computed(() => buildLeaveBalanceRows(balanceResponse.value))
const isHistoryOpen = computed(() => viewingBalanceId.value !== null)
const isAdjustOpen = computed(() => adjustingRow.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadBalances() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchLeaveBalances(buildLeaveBalanceParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadBalances()
      return
    }
    balanceResponse.value = listResponse
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadLeaveTypes() {
  try {
    const typeResponse = await fetchLeaveTypes({})
    leaveTypeOptions.value = buildBalanceTypeOptions(typeResponse?.leave_types)
  } catch (error) {
    toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

async function loadDepartments() {
  try {
    const departmentResponse = await fetchAllDepartments({})
    departmentOptions.value = (departmentResponse?.departments ?? []).map((department) => ({
      value: String(department.id),
      label: department.name,
    }))
  } catch (error) {
    toastRequestError(error, DEPARTMENTS_FAILED_MESSAGE)
  }
}

function applySearch() {
  const nextSearch = normalizeSearchText(searchInput.value)
  if (nextSearch === filters.value.search) return
  filters.value = applyLeaveFilterChange(filters.value, { key: SEARCH_KEY, value: nextSearch })
  loadBalances()
}

function changeFilter(filterChange) {
  if (filterChange.key === SEARCH_KEY) {
    searchInput.value = filterChange.value
    clearTimeout(searchDebounceTimer)
    searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
    return
  }
  filters.value = applyLeaveFilterChange(filters.value, filterChange)
  loadBalances()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadBalances()
}

function openAdjust(balanceRow) {
  adjustingRow.value = { ...balanceRow, year: balanceRow.year ?? Number(filters.value.year) }
}

function handleAdjusted() {
  adjustingRow.value = null
  loadBalances()
}

onMounted(() => {
  loadLeaveTypes()
  loadDepartments()
  loadBalances()
})
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="isCarryOverOpen = true">
        {{ CARRY_OVER_LABEL }}
      </button>
    </div>
    <LeaveBalanceFilterBar
      :year="filters.year"
      :leave-type-id="filters.leaveTypeId"
      :department-id="filters.departmentId"
      :search="searchInput"
      :year-options="yearOptions"
      :leave-type-options="leaveTypeOptions"
      :department-options="departmentOptions"
      @update:filter="changeFilter"
    />
    <DataTable :columns="LEAVE_BALANCE_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-employee="{ row }">
        <template v-if="row.employee">
          <span class="block font-semibold">{{ row.employee }}</span>
          <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
        </template>
      </template>
      <template v-for="numberKey in NUMBER_COLUMN_KEYS" :key="numberKey" #[`cell-${numberKey}`]="{ row, value }">
        <span :class="numberKey === AVAILABLE_KEY && row.isAvailableNegative ? 'text-danger' : ''" class="whitespace-nowrap tabular-nums">
          {{ value }}
        </span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end gap-2">
          <button
            v-if="row.balanceId !== null"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`History of ${row.type} for ${row.employeeName}`"
            @click="viewingBalanceId = row.balanceId"
          >
            <History :size="16" aria-hidden="true" />
            <span class="hidden sm:inline">{{ HISTORY_LABEL }}</span>
          </button>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`Adjust the balance of ${row.employeeName}`"
            @click="openAdjust(row)"
          >
            <SlidersHorizontal :size="16" aria-hidden="true" />
            <span class="hidden sm:inline">{{ ADJUST_LABEL }}</span>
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
      :is-disabled="isListLoading"
      @change-page="changePage"
    />
  </section>

  <LeaveBalanceModalView :is-open="isHistoryOpen" :balance-id="viewingBalanceId" @close="viewingBalanceId = null" />
  <LeaveAdjustmentModalView
    :is-open="isAdjustOpen"
    :balance-row="adjustingRow"
    :leave-type-options="leaveTypeOptions"
    :year-options="yearOptions"
    @close="adjustingRow = null"
    @saved="handleAdjusted"
  />
  <LeaveCarryOverModalView :is-open="isCarryOverOpen" @close="isCarryOverOpen = false" @changed="loadBalances" />
</template>
