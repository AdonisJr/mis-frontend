<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ReviewDetailSummary from '@/components/ReviewDetailSummary.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { acknowledgeMyReview, fetchMyReview } from '@/services/meService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { COMMENT_FIELD_KEYS, COMMENT_MAX_LENGTH, buildCommentPayload, findCommentErrors } from '@/utils/performanceReviewForm.js'

const HTTP_NOT_FOUND = 404
const COMMENT_ID = 'my-review-comment'
const FORM_ID = 'my-review-acknowledge-form'
const LOAD_FAILED_MESSAGE = 'Could not load the review.'
const ACKNOWLEDGE_SUCCESS_MESSAGE = 'Review acknowledged.'
const ACKNOWLEDGE_FAILED_MESSAGE = 'Could not acknowledge the review.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  reviewId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'acknowledged'])

const review = ref(null)
const commentForm = ref({ comment: '' })
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
let loadRequestId = 0

const toast = useToast()

const modalTitle = computed(() => (review.value ? `Review: ${review.value.cycle.name}` : 'Review'))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

async function loadReview() {
  const requestId = ++loadRequestId
  isLoading.value = true
  review.value = null
  try {
    const reviewResponse = await fetchMyReview(props.reviewId)
    if (requestId !== loadRequestId) return
    review.value = reviewResponse?.performance_review ?? null
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    if (error.response?.status === HTTP_NOT_FOUND) emit('close')
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function applyAcknowledgeError(error) {
  const routedError = routeValidationError(error, COMMENT_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || ACKNOWLEDGE_FAILED_MESSAGE)
    return emit('acknowledged')
  }
  if (Object.keys(routedError.fieldErrors).length === 0) toastRequestError(error, ACKNOWLEDGE_FAILED_MESSAGE)
}

async function acknowledgeReview() {
  if (isSaving.value || review.value === null) return
  fieldErrors.value = findCommentErrors(commentForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    await acknowledgeMyReview(review.value.id, buildCommentPayload(commentForm.value))
    toast.success(ACKNOWLEDGE_SUCCESS_MESSAGE)
    emit('acknowledged')
  } catch (error) {
    applyAcknowledgeError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (!isNowOpen || props.reviewId === null) return
    commentForm.value = { comment: '' }
    fieldErrors.value = {}
    loadReview()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="modalTitle" size="lg" @close="closeModal">
    <SkeletonRegion v-if="isLoading">
      <SkeletonFieldList :field-count="4" grid-class="grid grid-cols-1 gap-3" />
    </SkeletonRegion>
    <div v-if="review" class="space-y-4">
      <ReviewDetailSummary :review="review" />
      <form v-if="review.can_acknowledge" :id="FORM_ID" novalidate @submit.prevent="acknowledgeReview">
        <label :for="COMMENT_ID" class="mb-1 block text-sm font-semibold text-ink">Comment <span class="font-normal text-ink-muted">(optional)</span></label>
        <textarea
          :id="COMMENT_ID"
          v-model="commentForm.comment"
          rows="3"
          :maxlength="COMMENT_MAX_LENGTH"
          :class="INPUT_CLASS"
          :disabled="isSaving"
          :aria-invalid="Boolean(fieldErrors.comment)"
        ></textarea>
        <p v-if="fieldErrors.comment" class="mt-1 text-xs text-danger">{{ fieldErrors.comment[0] }}</p>
      </form>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Close</button>
      <button v-if="review?.can_acknowledge" type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Acknowledge' }}
      </button>
    </template>
  </Modal>
</template>
