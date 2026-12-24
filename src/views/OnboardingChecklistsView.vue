<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import RecruitmentFilterBar from '@/components/RecruitmentFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchOnboardingChecklists } from '@/services/onboardingService.js'
import {
  CHECKLIST_STATUS_OPTIONS,
  ONBOARDING_CHECKLIST_COLUMNS,
  buildChecklistRows,
} from '@/utils/onboardingDisplay.js'
import {
  applyFilterChange,
  buildChecklistListParams,
  createChecklistFilters,
} from '@/utils/recruitmentSearch.js'
import { applyPageChange, isPageBeyondLast, normalizeSearchText } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No onboarding checklists yet.'
const NO_MATCH_TEXT = 'No checklists match the search or filter.'
const SEARCH_DEBOUNCE_MS = 300
const LOAD_FAILED_MESSAGE = 'Could not load the checklists.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const checklists = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createChecklistFilters())
const searchInput = ref('')
const isListLoading = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const rows = computed(() => buildChecklistRows(checklists.value))
const emptyText = computed(() => (filters.value.search !== '' || filters.value.status !== '' ? NO_MATCH_TEXT : EMPTY_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadChecklists() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchOnboardingChecklists(buildChecklistListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadChecklists()
      return
    }
    checklists.value = listResponse?.onboarding_checklists ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function applySearch() {
  const nextSearch = normalizeSearchText(searchInput.value)
  if (nextSearch === filters.value.search) return
  filters.value = applyFilterChange(filters.value, { search: nextSearch })
  loadChecklists()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changeStatus(nextStatus) {
  filters.value = applyFilterChange(filters.value, { status: nextStatus })
  loadChecklists()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadChecklists()
}

onMounted(loadChecklists)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Onboarding</h2>
    </div>
    <RecruitmentFilterBar
      :search="searchInput"
      :filter-value="filters.status"
      :filter-options="CHECKLIST_STATUS_OPTIONS"
      filter-label="Show"
      all-label="All checklists"
      id-prefix="onboarding-checklists"
      @update:search="updateSearchInput"
      @update:filter-value="changeStatus"
    />
    <DataTable :columns="ONBOARDING_CHECKLIST_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isListLoading">
      <template #cell-employee="{ row }">
        <RouterLink :to="row.to" :class="LINK_CLASS">{{ row.employee }}</RouterLink>
      </template>
      <template #cell-pending="{ row }">
        <span :class="[CHIP_CLASS, row.pendingChip.colorClass]">{{ row.pendingChip.label }}</span>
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
</template>
