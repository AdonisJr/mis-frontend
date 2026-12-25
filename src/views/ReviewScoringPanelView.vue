<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import CriterionScoreRow from '@/components/CriterionScoreRow.vue'
import ReviewScoreSummary from '@/components/ReviewScoreSummary.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import * as hrReviewApi from '@/services/performanceService.js'
import * as queueReviewApi from '@/services/reviewQueueService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { REVIEW_SCOPE_HR, REVIEW_SCOPE_QUEUE, listReviewActions } from '@/utils/performanceReviewDisplay.js'
import {
  SCORE_FIELD_KEYS,
  buildScoresPayload,
  computePreviewScore,
  createScoreForm,
  findScoreErrors,
  listPayloadCriterionIds,
  mapScoreErrors,
} from '@/utils/performanceReviewForm.js'
import { findRatingBand, formatScoreText, getRatingLabel } from '@/utils/performanceScore.js'

const REVIEW_APIS = Object.freeze({ [REVIEW_SCOPE_HR]: hrReviewApi, [REVIEW_SCOPE_QUEUE]: queueReviewApi })
const ACTION_SCORE = 'score'
const SAVE_SUCCESS_MESSAGE = 'Scores saved.'
const SAVE_FAILED_MESSAGE = 'Could not save the scores.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const PREVIEW_HINT = 'Score every criterion to see the overall score.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  review: { type: Object, required: true },
  reviewScope: { type: String, required: true },
})

const emit = defineEmits(['saved', 'stale', 'update:isDirty'])

const scoreForm = ref(createScoreForm(props.review))
const rowErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const canScore = computed(() => listReviewActions(props.review, props.reviewScope).includes(ACTION_SCORE))
const previewScore = computed(() => computePreviewScore(props.review, scoreForm.value))
const isDirty = computed(() => JSON.stringify(scoreForm.value) !== JSON.stringify(createScoreForm(props.review)))
const summaryScore = computed(() => {
  if (!canScore.value) return props.review.overall_score
  return previewScore.value === null ? null : formatScoreText(previewScore.value)
})
const summaryLabel = computed(() => {
  if (!canScore.value) return props.review.rating_label
  return getRatingLabel(props.review.scale_labels, findRatingBand(previewScore.value)) || null
})
const hintText = computed(() => (canScore.value && previewScore.value === null ? PREVIEW_HINT : ''))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getRowError(criterionId, fieldKey) {
  return rowErrors.value[criterionId]?.[fieldKey]?.[0] ?? ''
}

function updateRow(criterionId, rowValue) {
  scoreForm.value = { ...scoreForm.value, [criterionId]: rowValue }
}

function applySaveError(error, payloadCriterionIds) {
  const routedError = routeValidationError(error, SCORE_FIELD_KEYS)
  rowErrors.value = mapScoreErrors(routedError.fieldErrors, payloadCriterionIds)
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return emit('stale')
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_FORBIDDEN) emit('stale')
}

async function saveScores() {
  if (isSaving.value || !canScore.value) return
  rowErrors.value = findScoreErrors(props.review, scoreForm.value)
  if (Object.keys(rowErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  const payloadCriterionIds = listPayloadCriterionIds(props.review, scoreForm.value)
  isSaving.value = true
  try {
    const saveResponse = await REVIEW_APIS[props.reviewScope].saveReviewScores(props.review.id, buildScoresPayload(props.review, scoreForm.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved', saveResponse?.performance_review)
  } catch (error) {
    applySaveError(error, payloadCriterionIds)
  } finally {
    isSaving.value = false
  }
}

watch(isDirty, (isNowDirty) => emit('update:isDirty', isNowDirty), { immediate: true })
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Scores</h2>
      <button v-if="canScore" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving" @click="saveScores">
        {{ isSaving ? 'Saving…' : 'Save scores' }}
      </button>
    </div>
    <div class="space-y-4 px-4 py-4">
      <ReviewScoreSummary :overall-score="summaryScore" :rating-label="summaryLabel" :is-preview="canScore" :hint-text="hintText" />
      <div v-for="section in review.sections" :key="section.id" class="space-y-2">
        <h3 class="text-sm font-bold text-ink">{{ section.title }}</h3>
        <CriterionScoreRow
          v-for="criterion in section.criteria"
          :key="criterion.id"
          :criterion="criterion"
          :scale-labels="review.scale_labels"
          :model-value="scoreForm[criterion.id]"
          :id-prefix="`criterion-${criterion.id}`"
          :score-error="getRowError(criterion.id, 'score')"
          :comment-error="getRowError(criterion.id, 'comment')"
          :is-score-saved="Number.isInteger(criterion.score)"
          :is-disabled="!canScore || isSaving"
          @update:model-value="updateRow(criterion.id, $event)"
        />
      </div>
    </div>
  </section>
</template>
