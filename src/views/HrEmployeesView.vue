<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrEmployeeFilterBar from '@/components/HrEmployeeFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import HrEmployeeFormModalView from '@/views/HrEmployeeFormModalView.vue'
import { EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { fetchHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPositions } from '@/services/positionService.js'
import {
  EMPLOYMENT_TYPE_OPTIONS,
  HR_EMPLOYEE_COLUMNS,
  formatEmployeeName,
  getEmploymentStatusChip,
  getOptionLabel,
} from '@/utils/hrEmployeeDisplay.js'
import {
  applyHrDepartmentChange,
  applyHrEmploymentTypeChange,
  applyHrPositionChange,
  applyHrStatusChange,
  buildHrEmployeeListParams,
  createHrEmployeeFilters,
} from '@/utils/hrEmployeeSearch.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import {
  FIRST_PAGE,
  applyPageChange,
  applySearchChange,
  isPageBeyondLast,
  normalizeSearchText,
} from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No employees yet.'
const NO_MATCH_TEXT = 'No employees match the search or filters.'
const SEARCH_DEBOUNCE_MS = 300
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load employees.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the departments and positions.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const employees = ref([])
const departmentOptions = ref([])
const positionOptions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createHrEmployeeFilters())
const searchInput = ref('')
const isListLoading = ref(false)
const isFormOpen = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()
const router = useRouter()

const emptyText = computed(() => {
  const { search, department_id, position_id, status, employment_type } = filters.value
  const hasFilter = [search, department_id, position_id, status, employment_type].some((filterValue) => filterValue !== '')
  return hasFilter ? NO_MATCH_TEXT : EMPTY_TEXT
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEmployees() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchHrEmployees(buildHrEmployeeListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadEmployees()
      return
    }
    employees.value = listResponse?.employees ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadFilterOptions() {
  try {
    const [departmentResponse, positionResponse] = await Promise.all([fetchAllDepartments({}), fetchAllPositions({})])
    const departmentList = departmentResponse?.departments ?? []
    const positionList = positionResponse?.positions ?? []
    departmentOptions.value = departmentList.map((department) => ({ value: String(department.id), label: department.name }))
    positionOptions.value = positionList.map((position) => ({ value: String(position.id), label: position.title }))
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === filters.value.search) return
  filters.value = applySearchChange(filters.value, searchInput.value)
  loadEmployees()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function cancelPendingSearch() {
  clearTimeout(searchDebounceTimer)
}

function changeDepartment(nextDepartmentId) {
  filters.value = applyHrDepartmentChange(filters.value, nextDepartmentId)
  loadEmployees()
}

function changePosition(nextPositionId) {
  filters.value = applyHrPositionChange(filters.value, nextPositionId)
  loadEmployees()
}

function changeStatus(nextStatus) {
  filters.value = applyHrStatusChange(filters.value, nextStatus)
  loadEmployees()
}

function changeEmploymentType(nextType) {
  filters.value = applyHrEmploymentTypeChange(filters.value, nextType)
  loadEmployees()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadEmployees()
}

function openEmployee(employee) {
  router.push({ name: EMPLOYEE_DETAIL_ROUTE_NAME, params: { employeeId: employee.id } })
}

function handleSaved(createdEmployee) {
  isFormOpen.value = false
  if (createdEmployee) return openEmployee(createdEmployee)
  filters.value = applyPageChange(filters.value, FIRST_PAGE)
  loadEmployees()
}

onMounted(() => {
  loadFilterOptions()
  loadEmployees()
})
onBeforeUnmount(cancelPendingSearch)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Employees</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        Add employee
      </button>
    </div>
    <HrEmployeeFilterBar
      :search-text="searchInput"
      :filters="filters"
      :department-options="departmentOptions"
      :position-options="positionOptions"
      @update:search="updateSearchInput"
      @update:departmentId="changeDepartment"
      @update:positionId="changePosition"
      @update:status="changeStatus"
      @update:employmentType="changeEmploymentType"
    />
    <DataTable
      :columns="HR_EMPLOYEE_COLUMNS"
      :rows="employees"
      :row-key="ROW_KEY"
      :empty-text="emptyText"
      :is-loading="isListLoading"
    >
      <template #cell-employee_no="{ value }">
        <span class="whitespace-nowrap font-mono text-xs">{{ value }}</span>
      </template>
      <template #cell-name="{ row }">
        <span class="block max-w-60 truncate font-semibold" :title="formatEmployeeName(row)">{{ formatEmployeeName(row) }}</span>
      </template>
      <template #cell-department="{ row }">{{ row.department?.name ?? NO_VALUE_LABEL }}</template>
      <template #cell-position="{ row }">{{ row.position?.title ?? NO_VALUE_LABEL }}</template>
      <template #cell-employment_type="{ value }">{{ getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, value) }}</template>
      <template #cell-employment_status="{ value }">
        <span :class="[CHIP_CLASS, getEmploymentStatusChip(value).colorClass]">{{ getEmploymentStatusChip(value).label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`Open ${formatEmployeeName(row)}`"
            @click="openEmployee(row)"
          >
            Open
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

  <HrEmployeeFormModalView :is-open="isFormOpen" :employee="null" @close="isFormOpen = false" @saved="handleSaved" />
</template>
