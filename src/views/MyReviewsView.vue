<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import RatingBandChip from '@/components/RatingBandChip.vue'
import ReviewStatusChip from '@/components/ReviewStatusChip.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyProfile, fetchMyReviews } from '@/services/meService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import MyReviewModalView from '@/views/MyReviewModalView.vue'
import { REVIEW_HISTORY_COLUMNS, buildOwnReviewRows } from '@/utils/performanceReviewDisplay.js'
import { NO_RECORD_TEXT } from '@/utils/selfServiceDisplay.js'

const ROW_KEY = 'id'
const PAGE_TITLE = 'Your performance reviews'
const EMPTY_TEXT = 'No reviews have been shared with you yet.'
const LOAD_FAILED_MESSAGE = 'Could not load your reviews.'
const OPEN_LABEL_PREFIX = 'Open the review of'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const reviews = ref([])
const failureText = ref('')
const isLoading = ref(false)
const openReviewId = ref(null)
let listRequestId = 0

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

const rows = computed(() => buildOwnReviewRows(reviews.value))
const isModalOpen = computed(() => openReviewId.value !== null)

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
    const listResponse = await fetchMyReviews()
    if (requestId !== listRequestId) return
    reviews.value = listResponse?.performance_reviews ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    reviews.value = []
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function handleAcknowledged() {
  openReviewId.value = null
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
    <DataTable v-else :columns="REVIEW_HISTORY_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-status="{ value }"><ReviewStatusChip :status="value" /></template>
      <template #cell-score="{ value }"><span class="tabular-nums">{{ value }}</span></template>
      <template #cell-rating="{ row }">
        <RatingBandChip :overall-score="row.overall_score" :rating-label="row.rating_label" />
      </template>
      <template #actions="{ row }">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="`${OPEN_LABEL_PREFIX} ${row.cycle}`" @click="openReviewId = row.id">
          Open
        </button>
      </template>
    </DataTable>
  </section>
  <MyReviewModalView
    :is-open="isModalOpen"
    :review-id="openReviewId"
    @close="openReviewId = null"
    @acknowledged="handleAcknowledged"
  />
</template>
