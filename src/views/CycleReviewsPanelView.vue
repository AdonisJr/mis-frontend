<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import RatingBandChip from '@/components/RatingBandChip.vue'
import ReviewStatusChip from '@/components/ReviewStatusChip.vue'
import TablePagination from '@/components/TablePagination.vue'
import { PERFORMANCE_REVIEW_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPerformanceReviews } from '@/services/performanceService.js'
import { REVIEW_LIST_COLUMNS, REVIEW_STATUS_OPTIONS, buildReviewRows } from '@/utils/performanceReviewDisplay.js'
import { buildCycleReviewListParams, createCycleReviewFilters } from '@/utils/performanceSearch.js'
import { applyFilterChange } from '@/utils/recruitmentSearch.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No reviews in this cycle yet.'
const NO_MATCH_TEXT = 'No reviews match the filter.'
const LOAD_FAILED_MESSAGE = 'Could not load the reviews.'
const UNASSIGNED_CHIP_CLASS = 'rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  cycleId: { type: Number, required: true },
  departmentOptions: { type: Array, default: () => [] },
})

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const reviews = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createCycleReviewFilters())
const isLoading = ref(false)
let listRequestId = 0

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReviews() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchPerformanceReviews(buildCycleReviewListParams(filters.value, props.cycleId))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadReviews()
      return
    }
    reviews.value = listResponse?.performance_reviews ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeFilter(filterPatch) {
  filters.value = applyFilterChange(filters.value, filterPatch)
  loadReviews()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadReviews()
}

function isFiltered() {
  return filters.value.department_id !== '' || filters.value.status !== '' || filters.value.needs_reviewer
}

onMounted(loadReviews)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Reviews</h2>
    </div>
    <div class="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-end">
      <div class="sm:w-52">
        <label for="cycle-reviews-department" class="mb-1 block text-sm font-semibold text-ink">Department</label>
        <select
          id="cycle-reviews-department"
          :value="filters.department_id"
          :class="INPUT_CLASS"
          :disabled="isLoading"
          @change="changeFilter({ department_id: $event.target.value })"
        >
          <option value="">All departments</option>
          <option v-for="option in departmentOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <div class="sm:w-44">
        <label for="cycle-reviews-status" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select
          id="cycle-reviews-status"
          :value="filters.status"
          :class="INPUT_CLASS"
          :disabled="isLoading"
          @change="changeFilter({ status: $event.target.value })"
        >
          <option value="">All statuses</option>
          <option v-for="option in REVIEW_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <label class="flex items-center gap-2 pb-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          class="size-4 rounded-sm border-line accent-accent focus-visible:ring-2 ring-focus"
          :checked="filters.needs_reviewer"
          :disabled="isLoading"
          @change="changeFilter({ needs_reviewer: $event.target.checked })"
        />
        Needs reviewer only
      </label>
    </div>
    <DataTable
      :columns="REVIEW_LIST_COLUMNS"
      :rows="buildReviewRows(reviews, PERFORMANCE_REVIEW_ROUTE_NAME)"
      :row-key="ROW_KEY"
      :empty-text="isFiltered() ? NO_MATCH_TEXT : EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template #cell-employee="{ row }">
        <RouterLink :to="row.to" :class="LINK_CLASS">{{ row.employee }}</RouterLink>
      </template>
      <template #cell-reviewer="{ row }">
        <span v-if="row.hasReviewer">{{ row.reviewer }}</span>
        <span v-else :class="UNASSIGNED_CHIP_CLASS">Unassigned</span>
      </template>
      <template #cell-status="{ value }"><ReviewStatusChip :status="value" /></template>
      <template #cell-score="{ value }"><span class="tabular-nums">{{ value }}</span></template>
      <template #cell-rating="{ row }">
        <RatingBandChip :overall-score="row.overall_score" :rating-label="row.rating_label" />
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
