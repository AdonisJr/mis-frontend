<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import RatingBandChip from '@/components/RatingBandChip.vue'
import ReviewStatusChip from '@/components/ReviewStatusChip.vue'
import TablePagination from '@/components/TablePagination.vue'
import { REVIEW_QUEUE_REVIEW_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyProfile } from '@/services/meService.js'
import { fetchQueueReviews } from '@/services/reviewQueueService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import { REVIEW_QUEUE_COLUMNS, REVIEW_STATUS_OPTIONS, buildReviewRows } from '@/utils/performanceReviewDisplay.js'
import { buildQueueListParams, createQueueFilters } from '@/utils/performanceSearch.js'
import { applyFilterChange } from '@/utils/recruitmentSearch.js'
import { NO_RECORD_TEXT } from '@/utils/selfServiceDisplay.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const PAGE_TITLE = 'Reviews assigned to you'
const EMPTY_TEXT = 'No reviews assigned to you.'
const NO_MATCH_TEXT = 'No reviews match the filter.'
const LOAD_FAILED_MESSAGE = 'Could not load your review queue.'
const UNASSIGNED_CHIP_CLASS = 'rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const reviews = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createQueueFilters())
const failureText = ref('')
const isLoading = ref(false)
let listRequestId = 0

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReviews() {
  const requestId = ++listRequestId
  isLoading.value = true
  failureText.value = ''
  try {
    const profileResponse = await fetchMyProfile()
    selfProfileStore.replaceProfile(profileResponse?.profile)
    const listResponse = await fetchQueueReviews(buildQueueListParams(filters.value))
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
    reviews.value = []
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeStatus(nextStatus) {
  filters.value = applyFilterChange(filters.value, { status: nextStatus })
  loadReviews()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadReviews()
}

onMounted(loadReviews)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PAGE_TITLE }}</h2>
    </div>
    <p v-if="failureText" class="px-4 py-6 text-sm text-ink-muted" role="status">{{ failureText }}</p>
    <template v-else>
      <div class="border-b border-line px-4 py-3 sm:w-52">
        <label for="review-queue-status" class="mb-1 block text-sm font-semibold text-ink">Status</label>
        <select id="review-queue-status" :value="filters.status" :class="INPUT_CLASS" :disabled="isLoading" @change="changeStatus($event.target.value)">
          <option value="">All statuses</option>
          <option v-for="option in REVIEW_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
      </div>
      <DataTable
        :columns="REVIEW_QUEUE_COLUMNS"
        :rows="buildReviewRows(reviews, REVIEW_QUEUE_REVIEW_ROUTE_NAME)"
        :row-key="ROW_KEY"
        :empty-text="filters.status === '' ? EMPTY_TEXT : NO_MATCH_TEXT"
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
    </template>
  </section>
</template>
