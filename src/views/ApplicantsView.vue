<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import RecruitmentFilterBar from '@/components/RecruitmentFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import ApplicantFormModalView from '@/views/ApplicantFormModalView.vue'
import { APPLICANT_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchApplicants } from '@/services/recruitmentService.js'
import { APPLICANT_COLUMNS, APPLICANT_SOURCE_OPTIONS, buildApplicantRows } from '@/utils/applicantDisplay.js'
import {
  applyFilterChange,
  buildApplicantListParams,
  createApplicantFilters,
} from '@/utils/recruitmentSearch.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast, normalizeSearchText } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No applicants yet.'
const NO_MATCH_TEXT = 'No applicants match the search or filter.'
const SEARCH_DEBOUNCE_MS = 300
const LOAD_FAILED_MESSAGE = 'Could not load the applicants.'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const applicants = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createApplicantFilters())
const searchInput = ref('')
const isListLoading = ref(false)
const isFormOpen = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const rows = computed(() => buildApplicantRows(applicants.value))
const emptyText = computed(() => (filters.value.search !== '' || filters.value.source !== '' ? NO_MATCH_TEXT : EMPTY_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadApplicants() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchApplicants(buildApplicantListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadApplicants()
      return
    }
    applicants.value = listResponse?.applicants ?? []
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
  loadApplicants()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changeSource(nextSource) {
  filters.value = applyFilterChange(filters.value, { source: nextSource })
  loadApplicants()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadApplicants()
}

function reloadFirstPage() {
  filters.value = applyPageChange(filters.value, FIRST_PAGE)
  loadApplicants()
}

onMounted(loadApplicants)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Applicants</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        Add applicant
      </button>
    </div>
    <RecruitmentFilterBar
      :search="searchInput"
      :filter-value="filters.source"
      :filter-options="APPLICANT_SOURCE_OPTIONS"
      filter-label="Source"
      all-label="All sources"
      id-prefix="applicants"
      @update:search="updateSearchInput"
      @update:filter-value="changeSource"
    />
    <DataTable :columns="APPLICANT_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isListLoading">
      <template #cell-name="{ row }">
        <RouterLink
          :to="{ name: APPLICANT_DETAIL_ROUTE_NAME, params: { applicantId: String(row.id) } }"
          :class="LINK_CLASS"
        >
          {{ row.name }}
        </RouterLink>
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

  <ApplicantFormModalView
    :is-open="isFormOpen"
    :applicant="null"
    @close="isFormOpen = false"
    @saved="reloadFirstPage"
    @stale="reloadFirstPage"
  />
</template>
