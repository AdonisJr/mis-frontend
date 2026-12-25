<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import DashboardBarChart from '@/components/DashboardBarChart.vue'
import DataTable from '@/components/DataTable.vue'
import RatingBandChip from '@/components/RatingBandChip.vue'
import ReviewStatusChip from '@/components/ReviewStatusChip.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchEmployeePerformanceReviews } from '@/services/performanceService.js'
import {
  REVIEW_HISTORY_COLUMNS,
  buildReviewHistoryRows,
  buildScoreTrendSeries,
  summarizeScoreTrend,
} from '@/utils/performanceReviewDisplay.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No performance reviews yet.'
const LOAD_FAILED_MESSAGE = 'Could not load the performance reviews.'
const CHART_TITLE = 'Score trend'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const props = defineProps({
  employeeId: { type: Number, required: true },
})

const reviews = ref([])
const isLoading = ref(false)
let loadRequestId = 0

const toast = useToast()

const historyRows = computed(() => buildReviewHistoryRows(reviews.value))
const trendSeries = computed(() => buildScoreTrendSeries(reviews.value))
const trendSummary = computed(() => summarizeScoreTrend(trendSeries.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReviews() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const reviewResponse = await fetchEmployeePerformanceReviews(props.employeeId)
    if (requestId !== loadRequestId) return
    reviews.value = reviewResponse?.performance_reviews ?? []
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

onMounted(loadReviews)
</script>

<template>
  <div class="space-y-4">
    <div v-if="trendSeries.length > 0" class="px-4 pt-4">
      <DashboardBarChart :title="CHART_TITLE" :series="trendSeries" :summary="trendSummary" orientation="horizontal" />
    </div>
    <DataTable :columns="REVIEW_HISTORY_COLUMNS" :rows="historyRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-cycle="{ row }">
        <RouterLink :to="row.to" :class="LINK_CLASS">{{ row.cycle }}</RouterLink>
      </template>
      <template #cell-status="{ value }"><ReviewStatusChip :status="value" /></template>
      <template #cell-score="{ value }"><span class="tabular-nums">{{ value }}</span></template>
      <template #cell-rating="{ row }">
        <RatingBandChip :overall-score="row.overall_score" :rating-label="row.rating_label" />
      </template>
    </DataTable>
  </div>
</template>
