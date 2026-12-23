<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import { FINAL_PAY_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { FINAL_PAY_LIST_COLUMNS, buildSeparatedEmployeeParams, buildSeparatedEmployeeRows } from '@/utils/finalPayDisplay.js'
import { createHrEmployeeFilters } from '@/utils/hrEmployeeSearch.js'
import { applyPageChange, applySearchChange, isPageBeyondLast, normalizeSearchText } from '@/utils/studentSearch.js'

const SECTION_TITLE = 'Final pay'
const SECTION_HINT = 'Separated employees. Open one to see the final pay summary and create the run.'
const SEARCH_ID = 'final-pay-search'
const SEARCH_LABEL = 'Search separated employees'
const SEARCH_DEBOUNCE_MS = 300
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No separated employees.'
const NO_MATCH_TEXT = 'No separated employees match the search.'
const OPEN_LABEL = 'Open'
const LOAD_FAILED_MESSAGE = 'Could not load the separated employees.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LINK_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const toast = useToast()

const employees = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createHrEmployeeFilters())
const searchInput = ref('')
const isLoading = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const rows = computed(() => buildSeparatedEmployeeRows(employees.value))
const emptyText = computed(() => (filters.value.search === '' ? EMPTY_TEXT : NO_MATCH_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEmployees() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchHrEmployees(buildSeparatedEmployeeParams(filters.value))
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
    if (requestId === listRequestId) isLoading.value = false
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

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadEmployees()
}

onMounted(loadEmployees)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <p class="text-xs text-ink-muted">{{ SECTION_HINT }}</p>
    </div>
    <div class="border-b border-line px-4 py-3">
      <label :for="SEARCH_ID" class="mb-1 block text-sm font-semibold text-ink">{{ SEARCH_LABEL }}</label>
      <input
        :id="SEARCH_ID"
        type="search"
        autocomplete="off"
        :value="searchInput"
        :class="INPUT_CLASS"
        class="sm:max-w-sm"
        @input="updateSearchInput($event.target.value)"
      />
    </div>
    <DataTable :columns="FINAL_PAY_LIST_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isLoading">
      <template #cell-employee_no="{ row }"><span class="font-mono text-xs">{{ row.employeeNo }}</span></template>
      <template #cell-name="{ row }">{{ row.nameText }}</template>
      <template #cell-department="{ row }">{{ row.departmentText }}</template>
      <template #cell-position="{ row }">{{ row.positionText }}</template>
      <template #actions="{ row }">
        <RouterLink
          :to="{ name: FINAL_PAY_DETAIL_ROUTE_NAME, params: { employeeId: String(row.id) } }"
          :class="LINK_BUTTON_CLASS"
          :aria-label="`Open final pay for ${row.nameText}`"
        >
          {{ OPEN_LABEL }}
        </RouterLink>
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
