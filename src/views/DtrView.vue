<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import DtrDayCell from '@/components/DtrDayCell.vue'
import DtrFilterBar from '@/components/DtrFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import PayPeriodPickerPanelView from '@/views/PayPeriodPickerPanelView.vue'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchDailyRecords } from '@/services/timekeepingService.js'
import { buildDtrColumns, buildDtrRows, isLockedPeriod } from '@/utils/dtrDisplay.js'
import {
  FIRST_PAGE,
  applyPageChange,
  applySearchChange,
  isPageBeyondLast,
  normalizeSearchText,
} from '@/utils/studentSearch.js'
import { buildDtrParams, createDtrFilters } from '@/utils/timekeepingSearch.js'

const SECTION_TITLE = 'Daily time record'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No employees in this pay period.'
const LOCKED_BANNER_TEXT = 'This pay period is in payroll. Its records are locked.'
const SEARCH_DEBOUNCE_MS = 300
const LOAD_FAILED_MESSAGE = 'Could not load the DTR.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the departments.'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const dtrResponse = ref(null)
const departmentOptions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createDtrFilters())
const searchInput = ref('')
const isLoading = ref(false)
let dtrRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const dateList = computed(() => (Array.isArray(dtrResponse.value?.dates) ? dtrResponse.value.dates : []))
const columns = computed(() => buildDtrColumns(dateList.value))
const rows = computed(() => buildDtrRows(dtrResponse.value))
const isLocked = computed(() => dtrResponse.value !== null && isLockedPeriod(dtrResponse.value.pay_period))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function clearDtr() {
  dtrResponse.value = null
  pageMeta.value = createEmptyPageMeta()
}

async function loadDtr() {
  const dtrParams = buildDtrParams(filters.value)
  const requestId = ++dtrRequestId
  if (dtrParams === null) {
    clearDtr()
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const listResponse = await fetchDailyRecords(dtrParams)
    if (requestId !== dtrRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadDtr()
      return
    }
    dtrResponse.value = listResponse
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== dtrRequestId) return
    clearDtr()
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === dtrRequestId) isLoading.value = false
  }
}

async function loadDepartments() {
  try {
    const departmentResponse = await fetchAllDepartments({})
    const departmentList = departmentResponse?.departments ?? []
    departmentOptions.value = departmentList.map((department) => ({ value: String(department.id), label: department.name }))
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function selectPeriod(period) {
  filters.value = { ...filters.value, payPeriodId: period ? String(period.id) : '', page: FIRST_PAGE }
  loadDtr()
}

function changeDepartment(nextDepartmentId) {
  filters.value = { ...filters.value, departmentId: nextDepartmentId, page: FIRST_PAGE }
  loadDtr()
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === filters.value.search) return
  filters.value = applySearchChange(filters.value, searchInput.value)
  loadDtr()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadDtr()
}

onMounted(loadDepartments)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <PayPeriodPickerPanelView @select="selectPeriod" />

  <section class="mt-4 rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
    </div>
    <DtrFilterBar
      :department-id="filters.departmentId"
      :search="searchInput"
      :department-options="departmentOptions"
      @update:department-id="changeDepartment"
      @update:search="updateSearchInput"
    />
    <p v-if="isLocked" class="border-b border-line bg-warning-soft px-4 py-2 text-sm font-semibold text-warning" role="status">
      {{ LOCKED_BANNER_TEXT }}
    </p>
    <DataTable :columns="columns" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-employee="{ row }">
        <span class="block min-w-40 font-semibold">{{ row.employeeText }}</span>
        <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
        <span class="block text-xs text-ink-muted">{{ row.departmentText }}</span>
      </template>
      <template v-for="dateKey in dateList" :key="dateKey" #[`cell-${dateKey}`]="{ row }">
        <DtrDayCell :cell="row.cells[dateKey] ?? null" />
      </template>
    </DataTable>
    <TablePagination
      v-if="pageMeta.total > 0"
      :current-page="pageMeta.current_page"
      :last-page="pageMeta.last_page"
      :per-page="pageMeta.per_page"
      :total="pageMeta.total"
      :is-disabled="isLoading"
      @change-page="changePage"
    />
  </section>
</template>
