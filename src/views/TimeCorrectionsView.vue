<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import TimekeepingRequestFilterBar from '@/components/TimekeepingRequestFilterBar.vue'
import TimeCorrectionFormModalView from '@/views/TimeCorrectionFormModalView.vue'
import TimekeepingRequestModalView from '@/views/TimekeepingRequestModalView.vue'
import { fetchAllHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchTimeCorrections } from '@/services/timeCorrectionService.js'
import { buildEmployeeOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'
import {
  CORRECTION_COLUMNS,
  REQUEST_KIND_CORRECTION,
  buildCorrectionRows,
} from '@/utils/timekeepingRequestDisplay.js'
import { applyRequestFilterChange, buildRequestParams, createRequestFilters } from '@/utils/timekeepingSearch.js'

const SECTION_TITLE = 'Corrections'
const ADD_LABEL = 'Add correction'
const REVIEW_LABEL = 'Review'
const ROW_KEY = 'key'
const FILTER_ID_PREFIX = 'time-correction'
const EMPTY_TEXT = 'No corrections match these filters.'
const LOAD_FAILED_MESSAGE = 'Could not load the corrections.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the employees.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const corrections = ref([])
const employeeOptions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createRequestFilters())
const isListLoading = ref(false)
const isFormOpen = ref(false)
const reviewingId = ref(null)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildCorrectionRows(corrections.value))
const isReviewOpen = computed(() => reviewingId.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCorrections() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchTimeCorrections(buildRequestParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadCorrections()
      return
    }
    corrections.value = listResponse?.time_corrections ?? []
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
    const employeeList = employeeResponse?.employees ?? []
    employeeOptions.value = employeeList.map((employee) => ({
      value: String(employee.id),
      label: buildEmployeeOptionLabel(employee),
    }))
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function changeFilter(filterChange) {
  filters.value = applyRequestFilterChange(filters.value, filterChange)
  loadCorrections()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadCorrections()
}

function handleSaved() {
  isFormOpen.value = false
  loadCorrections()
}

onMounted(() => {
  loadEmployees()
  loadCorrections()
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
    <TimekeepingRequestFilterBar
      :status="filters.status"
      :employee-id="filters.employeeId"
      :date-from="filters.dateFrom"
      :date-to="filters.dateTo"
      :employee-options="employeeOptions"
      :id-prefix="FILTER_ID_PREFIX"
      @update:filter="changeFilter"
    />
    <DataTable :columns="CORRECTION_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-employee="{ row }">
        <span class="block font-semibold">{{ row.employee }}</span>
        <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
      </template>
      <template #cell-date="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-times="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-reason="{ value }"><span class="block max-w-64 truncate" :title="value">{{ value }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`Review the correction for ${row.employee}`"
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

  <TimeCorrectionFormModalView
    :is-open="isFormOpen"
    :employee-options="employeeOptions"
    @close="isFormOpen = false"
    @saved="handleSaved"
  />

  <TimekeepingRequestModalView
    :is-open="isReviewOpen"
    :request-kind="REQUEST_KIND_CORRECTION"
    :request-id="reviewingId"
    @close="reviewingId = null"
    @changed="loadCorrections"
  />
</template>
