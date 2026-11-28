<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import ParentRowActions from '@/components/ParentRowActions.vue'
import TablePagination from '@/components/TablePagination.vue'
import ParentAccountActionModalView from '@/views/ParentAccountActionModalView.vue'
import { fetchParents } from '@/services/parentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { applyStatusChange } from '@/utils/employeeSearch.js'
import {
  MOBILE_ACCOUNT_ACTION_DEACTIVATE,
  MOBILE_ACCOUNT_ACTION_REACTIVATE,
  MOBILE_ACCOUNT_ACTION_RESET,
  getMobileAccountStatusChip,
} from '@/utils/mobileAccountDisplay.js'
import { formatLinkedChildren, formatMobileNumber } from '@/utils/parentDisplay.js'
import { PARENT_STATUS_OPTIONS, buildParentListParams, createParentFilters } from '@/utils/parentSearch.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'
import {
  applyPageChange,
  applySearchChange,
  isPageBeyondLast,
  normalizeSearchText,
} from '@/utils/studentSearch.js'

const PARENT_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'mobile_number', label: 'Mobile number' },
  { key: 'email', label: 'Email' },
  { key: 'children', label: 'Children' },
  { key: 'status', label: 'Status' },
]
const ROW_KEY = 'id'
const EMPTY_TEXT = "No parent accounts yet. Create one from a student's Parents panel."
const NO_MATCH_TEXT = 'No parents match the search or status.'
const LOAD_FAILED_MESSAGE = 'Could not load parents.'
const SEARCH_DEBOUNCE_MS = 300
const SEARCH_INPUT_ID = 'parent-search'
const STATUS_FILTER_ID = 'parent-status-filter'
const SEARCH_PLACEHOLDER = 'Name or mobile number'
const ALL_STATUSES_LABEL = 'All statuses'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-accent ring-offset-1 disabled:bg-page'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const parents = ref([])
const pageMeta = ref(createEmptyPageMeta())
const listFilters = ref(createParentFilters())
const searchInput = ref('')
const isListLoading = ref(false)
const accountAction = ref(null)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const emptyText = computed(() => {
  const hasActiveFilter = listFilters.value.search !== '' || listFilters.value.status !== ''
  return hasActiveFilter ? NO_MATCH_TEXT : EMPTY_TEXT
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadParents() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchParents(buildParentListParams(listFilters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      listFilters.value = applyPageChange(listFilters.value, listResponse.meta.last_page)
      loadParents()
      return
    }
    parents.value = listResponse?.parents ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === listFilters.value.search) return
  listFilters.value = applySearchChange(listFilters.value, searchInput.value)
  loadParents()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function cancelPendingSearch() {
  clearTimeout(searchDebounceTimer)
}

function changeStatus(nextStatus) {
  listFilters.value = applyStatusChange(listFilters.value, nextStatus)
  loadParents()
}

function changePage(nextPage) {
  listFilters.value = applyPageChange(listFilters.value, nextPage)
  loadParents()
}

onMounted(loadParents)
onBeforeUnmount(cancelPendingSearch)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Parents</h2>
    </div>
    <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
      <div class="sm:flex-1">
        <label :for="SEARCH_INPUT_ID" class="mb-1 block text-sm font-semibold text-ink">Search</label>
        <input
          :id="SEARCH_INPUT_ID"
          type="search"
          :value="searchInput"
          :placeholder="SEARCH_PLACEHOLDER"
          :maxlength="TEXT_MAX_LENGTH"
          :class="INPUT_CLASS"
          @input="updateSearchInput($event.target.value)"
        />
      </div>
      <div class="sm:w-56">
        <label :for="STATUS_FILTER_ID" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select
          :id="STATUS_FILTER_ID"
          :value="listFilters.status"
          :class="INPUT_CLASS"
          @change="changeStatus($event.target.value)"
        >
          <option value="">{{ ALL_STATUSES_LABEL }}</option>
          <option v-for="statusOption in PARENT_STATUS_OPTIONS" :key="statusOption.value" :value="statusOption.value">
            {{ statusOption.label }}
          </option>
        </select>
      </div>
    </div>
    <DataTable
      :columns="PARENT_COLUMNS"
      :rows="parents"
      :row-key="ROW_KEY"
      :empty-text="emptyText"
      :is-loading="isListLoading"
    >
      <template #cell-name="{ row }">
        <span class="font-semibold">{{ row.name }}</span>
      </template>
      <template #cell-mobile_number="{ value }">
        <span class="whitespace-nowrap tabular-nums">{{ formatMobileNumber(value) }}</span>
      </template>
      <template #cell-email="{ value }">
        {{ value ?? NO_VALUE_LABEL }}
      </template>
      <template #cell-children="{ row }">
        <span class="block max-w-72 truncate" :title="formatLinkedChildren(row.children)">
          {{ formatLinkedChildren(row.children) }}
        </span>
      </template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, getMobileAccountStatusChip(row.status).colorClass]">
          {{ getMobileAccountStatusChip(row.status).label }}
        </span>
      </template>
      <template #actions="{ row }">
        <ParentRowActions
          :status="row.status"
          @reset="accountAction = { parent: row, action: MOBILE_ACCOUNT_ACTION_RESET }"
          @deactivate="accountAction = { parent: row, action: MOBILE_ACCOUNT_ACTION_DEACTIVATE }"
          @reactivate="accountAction = { parent: row, action: MOBILE_ACCOUNT_ACTION_REACTIVATE }"
        />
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

  <ParentAccountActionModalView :account-action="accountAction" @changed="loadParents" @close="accountAction = null" />
</template>
