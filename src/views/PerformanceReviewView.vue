<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import ReviewEventList from '@/components/ReviewEventList.vue'
import ReviewStatusChip from '@/components/ReviewStatusChip.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import ReviewGoalsPanelView from '@/views/ReviewGoalsPanelView.vue'
import ReviewObservationsPanelView from '@/views/ReviewObservationsPanelView.vue'
import ReviewReassignModalView from '@/views/ReviewReassignModalView.vue'
import ReviewScoringPanelView from '@/views/ReviewScoringPanelView.vue'
import ReviewTransitionModalView from '@/views/ReviewTransitionModalView.vue'
import {
  REVIEW_CYCLES_ROUTE_NAME,
  REVIEW_CYCLE_DETAIL_ROUTE_NAME,
  REVIEW_QUEUE_REVIEW_ROUTE_NAME,
  REVIEW_QUEUE_ROUTE_NAME,
} from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import * as hrReviewApi from '@/services/performanceService.js'
import * as queueReviewApi from '@/services/reviewQueueService.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import {
  REVIEW_SCOPE_HR,
  REVIEW_SCOPE_QUEUE,
  buildReviewEventRows,
  formatReviewerName,
  listReviewActions,
} from '@/utils/performanceReviewDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const REVIEW_APIS = Object.freeze({ [REVIEW_SCOPE_HR]: hrReviewApi, [REVIEW_SCOPE_QUEUE]: queueReviewApi })
const HTTP_NOT_FOUND = 404
const ACTION_SUBMIT = 'submit'
const ACTION_REOPEN = 'reopen'
const ACTION_ACKNOWLEDGE = 'acknowledge'
const ACTION_REASSIGN = 'reassign'
const LOAD_FAILED_MESSAGE = 'Could not load the review.'
const UNSAVED_HINT = 'Save your changes before submitting.'
const DOT_SEPARATOR = ' · '
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const review = ref(null)
const isLoading = ref(false)
const contentKey = ref(0)
const isScoresDirty = ref(false)
const isGoalsDirty = ref(false)
const transitionAction = ref(null)
const reassigningReview = ref(null)
let loadRequestId = 0

const reviewId = computed(() => Number(route.params.reviewId))
const reviewScope = computed(() => (route.name === REVIEW_QUEUE_REVIEW_ROUTE_NAME ? REVIEW_SCOPE_QUEUE : REVIEW_SCOPE_HR))
const reviewApi = computed(() => REVIEW_APIS[reviewScope.value])
const actions = computed(() => listReviewActions(review.value, reviewScope.value))
const isDirty = computed(() => isScoresDirty.value || isGoalsDirty.value)
const backLabel = computed(() => (reviewScope.value === REVIEW_SCOPE_QUEUE ? 'Back to the review queue' : 'Back to the cycle'))
const backRoute = computed(() => {
  if (reviewScope.value === REVIEW_SCOPE_QUEUE) return { name: REVIEW_QUEUE_ROUTE_NAME }
  if (review.value === null) return { name: REVIEW_CYCLES_ROUTE_NAME }
  return { name: REVIEW_CYCLE_DETAIL_ROUTE_NAME, params: { cycleId: String(review.value.cycle.id) } }
})
const eventRows = computed(() => buildReviewEventRows(review.value?.events))
const infoLine = computed(() => {
  if (review.value === null) return ''
  const departmentText = review.value.employee.department ?? NO_VALUE_LABEL
  return [departmentText, review.value.cycle.name, review.value.template.name].join(DOT_SEPARATOR)
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function hasAction(reviewAction) {
  return actions.value.includes(reviewAction)
}

async function loadReview() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const reviewResponse = await reviewApi.value.fetchReview(reviewId.value)
    if (requestId !== loadRequestId) return
    review.value = reviewResponse?.performance_review ?? null
    contentKey.value += 1
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) router.replace(backRoute.value)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function replaceReview(nextReview) {
  transitionAction.value = null
  reassigningReview.value = null
  if (!nextReview) return loadReview()
  review.value = nextReview
  contentKey.value += 1
}

function handleStale() {
  transitionAction.value = null
  reassigningReview.value = null
  loadReview()
}

watch([reviewId, reviewScope], () => {
  review.value = null
  loadReview()
})

onMounted(loadReview)
</script>

<template>
  <SkeletonRegion v-if="isLoading && !review" class="space-y-4">
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="4" grid-class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>
  <template v-if="review">
    <div class="space-y-4">
      <RouterLink :to="backRoute" :class="LINK_CLASS">{{ backLabel }}</RouterLink>
      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
          <div class="space-y-1">
            <h2 class="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
              {{ review.employee.employee_no }}{{ DOT_SEPARATOR }}{{ formatEmployeeName(review.employee) }}
              <ReviewStatusChip :status="review.status" />
            </h2>
            <p class="text-sm text-ink-muted">{{ infoLine }}</p>
            <p class="text-sm text-ink-muted">Reviewer: {{ formatReviewerName(review) }}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button v-if="hasAction(ACTION_REASSIGN)" type="button" :class="SECONDARY_BUTTON_CLASS" @click="reassigningReview = review">
              Reassign reviewer
            </button>
            <button v-if="hasAction(ACTION_REOPEN)" type="button" :class="SECONDARY_BUTTON_CLASS" @click="transitionAction = ACTION_REOPEN">
              Reopen
            </button>
            <button v-if="hasAction(ACTION_ACKNOWLEDGE)" type="button" :class="SECONDARY_BUTTON_CLASS" @click="transitionAction = ACTION_ACKNOWLEDGE">
              Mark acknowledged on paper
            </button>
            <button v-if="hasAction(ACTION_SUBMIT)" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isDirty" @click="transitionAction = ACTION_SUBMIT">
              Submit
            </button>
          </div>
        </div>
        <p v-if="hasAction(ACTION_SUBMIT) && isDirty" class="border-t border-line px-4 py-2 text-xs text-ink-muted" role="status">{{ UNSAVED_HINT }}</p>
      </section>
      <ReviewScoringPanelView
        :key="`scores-${contentKey}`"
        :review="review"
        :review-scope="reviewScope"
        @update:is-dirty="isScoresDirty = $event"
        @saved="replaceReview"
        @stale="handleStale"
      />
      <ReviewObservationsPanelView
        v-if="review.has_observations"
        :key="`observations-${contentKey}`"
        :review="review"
        :review-scope="reviewScope"
        @saved="replaceReview"
        @stale="handleStale"
      />
      <ReviewGoalsPanelView
        :key="`goals-${contentKey}`"
        :review="review"
        :review-scope="reviewScope"
        @update:is-dirty="isGoalsDirty = $event"
        @saved="replaceReview"
        @stale="handleStale"
      />
      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h2 class="text-sm font-bold text-ink">History</h2>
        </div>
        <ReviewEventList :event-rows="eventRows" />
      </section>
    </div>
    <ReviewReassignModalView :review="reassigningReview" @close="reassigningReview = null" @saved="replaceReview" @stale="handleStale" />
    <ReviewTransitionModalView
      :review="review"
      :transition-action="transitionAction"
      :review-scope="reviewScope"
      @close="transitionAction = null"
      @saved="replaceReview"
      @stale="handleStale"
    />
  </template>
</template>
