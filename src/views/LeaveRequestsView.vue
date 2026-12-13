<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import LeaveRequestFilterBar from '@/components/LeaveRequestFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import LeaveRequestFormModalView from '@/views/LeaveRequestFormModalView.vue'
import LeaveRequestModalView from '@/views/LeaveRequestModalView.vue'
import { fetchAllHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchLeaveRequests } from '@/services/leaveRequestService.js'
import { fetchLeaveTypes } from '@/services/leaveTypeService.js'
import { LEAVE_REQUEST_COLUMNS, buildLeaveEmployeeOptions, buildLeaveRequestRows } from '@/utils/leaveRequestDisplay.js'
import { applyLeaveFilterChange, buildLeaveRequestParams, createLeaveRequestFilters } from '@/utils/leaveSearch.js'
import { buildLeaveTypeOptions } from '@/utils/leaveTypeDisplay.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const SECTION_TITLE = 'Leave requests'
const ADD_LABEL = 'Add leave request'
const REVIEW_LABEL = 'Review'
const ROW_KEY = 'key'
const FILTER_ID_PREFIX = 'leave-request'
const EMPTY_TEXT = 'No leave requests match these filters.'
const LOAD_FAILED_MESSAGE = 'Could not load the leave requests.'
const EMPLOYEES_FAILED_MESSAGE = 'Could not load the employees.'
const TYPES_FAILED_MESSAGE = 'Could not load the leave types.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const leaveRequests = ref([])
const employeeOptions = ref([])
const leaveTypeOptions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createLeaveRequestFilters())
const isListLoading = ref(false)
const isFormOpen = ref(false)
const reviewingId = ref(null)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildLeaveRequestRows(leaveRequests.value))
const isReviewOpen = computed(() => reviewingId.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadLeaveRequests() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchLeaveRequests(buildLeaveRequestParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadLeaveRequests()
      return
    }
    leaveRequests.value = listResponse?.leave_requests ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadEmployees() {
  try {
    const employeeResponse = await fetchAllHrEmployees({})
    employeeOptions.value = buildLeaveEmployeeOptions(employeeResponse?.employees)
  } catch (error) {
    toastRequestError(error, EMPLOYEES_FAILED_MESSAGE)
  }
}

async function loadLeaveTypes() {
  try {
    const typeResponse = await fetchLeaveTypes({})
    leaveTypeOptions.value = buildLeaveTypeOptions(typeResponse?.leave_types)
  } catch (error) {
    toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

function changeFilter(filterChange) {
  filters.value = applyLeaveFilterChange(filters.value, filterChange)
  loadLeaveRequests()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadLeaveRequests()
}

function handleSaved() {
  isFormOpen.value = false
  loadLeaveRequests()
}

onMounted(() => {
  loadEmployees()
  loadLeaveTypes()
  loadLeaveRequests()
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <LeaveRequestFilterBar
      :status="filters.status"
      :employee-id="filters.employeeId"
      :leave-type-id="filters.leaveTypeId"
      :date-from="filters.dateFrom"
      :date-to="filters.dateTo"
      :employee-options="employeeOptions"
      :leave-type-options="leaveTypeOptions"
      :id-prefix="FILTER_ID_PREFIX"
      @update:filter="changeFilter"
    />
    <DataTable :columns="LEAVE_REQUEST_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-employee="{ row }">
        <span class="block font-semibold">{{ row.employee }}</span>
        <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
      </template>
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
            :aria-label="`Review the leave request of ${row.employee}`"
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
      :is-disabled="isListLoading"
      @change-page="changePage"
    />
  </section>

  <LeaveRequestFormModalView
    :is-open="isFormOpen"
    :employee-options="employeeOptions"
    :leave-type-options="leaveTypeOptions"
    @close="isFormOpen = false"
    @saved="handleSaved"
  />

  <LeaveRequestModalView :is-open="isReviewOpen" :request-id="reviewingId" @close="reviewingId = null" @changed="loadLeaveRequests" />
</template>
