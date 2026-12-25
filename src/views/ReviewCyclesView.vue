<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import ReviewCycleFormModalView from '@/views/ReviewCycleFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchReviewCycles } from '@/services/performanceService.js'
import { fetchSchoolYears } from '@/services/schoolYearService.js'
import { applyFilterChange } from '@/utils/recruitmentSearch.js'
import { buildCycleListParams, createCycleFilters } from '@/utils/performanceSearch.js'
import { CYCLE_STATUS_OPTIONS, REVIEW_CYCLE_COLUMNS, buildCycleRows } from '@/utils/reviewCycleDisplay.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No review cycles yet.'
const NO_MATCH_TEXT = 'No review cycles match the filter.'
const LOAD_FAILED_MESSAGE = 'Could not load the review cycles.'
const YEARS_FAILED_MESSAGE = 'Could not load the school years.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const cycles = ref([])
const schoolYears = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createCycleFilters())
const isListLoading = ref(false)
const isFormOpen = ref(false)
let listRequestId = 0

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCycles() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchReviewCycles(buildCycleListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadCycles()
      return
    }
    cycles.value = listResponse?.review_cycles ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadSchoolYears() {
  try {
    const yearResponse = await fetchSchoolYears()
    schoolYears.value = yearResponse?.school_years ?? []
  } catch (error) {
    toastRequestError(error, YEARS_FAILED_MESSAGE)
  }
}

function changeFilter(filterPatch) {
  filters.value = applyFilterChange(filters.value, filterPatch)
  loadCycles()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadCycles()
}

function handleSaved() {
  isFormOpen.value = false
  filters.value = applyPageChange(filters.value, FIRST_PAGE)
  loadCycles()
}

onMounted(() => {
  loadSchoolYears()
  loadCycles()
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Review cycles</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        Add cycle
      </button>
    </div>
    <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
      <div class="sm:w-52">
        <label for="review-cycles-school-year" class="mb-1 block text-sm font-semibold text-ink">School year</label>
        <select
          id="review-cycles-school-year"
          :value="filters.school_year_id"
          :class="INPUT_CLASS"
          :disabled="isListLoading"
          @change="changeFilter({ school_year_id: $event.target.value })"
        >
          <option value="">All school years</option>
          <option v-for="schoolYear in schoolYears" :key="schoolYear.id" :value="String(schoolYear.id)">{{ schoolYear.name }}</option>
        </select>
      </div>
      <div class="sm:w-44">
        <label for="review-cycles-status" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select
          id="review-cycles-status"
          :value="filters.status"
          :class="INPUT_CLASS"
          :disabled="isListLoading"
          @change="changeFilter({ status: $event.target.value })"
        >
          <option value="">All statuses</option>
          <option v-for="option in CYCLE_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
    </div>
    <DataTable
      :columns="REVIEW_CYCLE_COLUMNS"
      :rows="buildCycleRows(cycles)"
      :row-key="ROW_KEY"
      :empty-text="filters.school_year_id === '' && filters.status === '' ? EMPTY_TEXT : NO_MATCH_TEXT"
      :is-loading="isListLoading"
    >
      <template #cell-name="{ row }">
        <RouterLink :to="row.to" :class="LINK_CLASS">{{ row.name }}</RouterLink>
      </template>
      <template #cell-status="{ value }">
        <span :class="[CHIP_CLASS, value.colorClass]">{{ value.label }}</span>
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
  <ReviewCycleFormModalView :is-open="isFormOpen" :cycle="null" @close="isFormOpen = false" @saved="handleSaved" @stale="loadCycles" />
</template>
