<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import * as hrReviewApi from '@/services/performanceService.js'
import * as queueReviewApi from '@/services/reviewQueueService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { REVIEW_SCOPE_HR, REVIEW_SCOPE_QUEUE } from '@/utils/performanceReviewDisplay.js'
import { NOTE_FIELD_KEYS, NOTE_MAX_LENGTH, buildNotePayload, findNoteErrors } from '@/utils/performanceReviewForm.js'

const REVIEW_APIS = Object.freeze({ [REVIEW_SCOPE_HR]: hrReviewApi, [REVIEW_SCOPE_QUEUE]: queueReviewApi })
const TRANSITION_REOPEN = 'reopen'
const TRANSITION_ACKNOWLEDGE = 'acknowledge'
const TRANSITION_TITLES = Object.freeze({
  submit: 'Submit review',
  reopen: 'Reopen review',
  acknowledge: 'Mark acknowledged on paper',
})
const TRANSITION_SUCCESS_MESSAGES = Object.freeze({
  submit: 'Review submitted.',
  reopen: 'Review reopened.',
  acknowledge: 'Marked acknowledged.',
})
const TRANSITION_FAILED_MESSAGE = 'Could not change the review.'
const FORM_ID = 'review-transition-form'
const NOTE_ID = 'review-transition-note'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  review: { type: Object, default: null },
  transitionAction: { type: String, default: null },
  reviewScope: { type: String, required: true },
})

const emit = defineEmits(['saved', 'stale', 'close'])

const noteForm = ref({ note: '' })
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isOpen = computed(() => props.review !== null && props.transitionAction !== null)
const modalTitle = computed(() => TRANSITION_TITLES[props.transitionAction] ?? '')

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

function runTransition(notePayload) {
  const reviewId = props.review.id
  if (props.transitionAction === TRANSITION_REOPEN) return hrReviewApi.reopenReview(reviewId, notePayload)
  if (props.transitionAction === TRANSITION_ACKNOWLEDGE) return hrReviewApi.acknowledgeReview(reviewId, notePayload)
  return REVIEW_APIS[props.reviewScope].submitReview(reviewId, notePayload)
}

function applyTransitionError(error) {
  const routedError = routeValidationError(error, NOTE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || TRANSITION_FAILED_MESSAGE)
    emit('stale')
    return emit('close')
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return
  toastRequestError(error, TRANSITION_FAILED_MESSAGE)
  if (error.response?.status === HTTP_FORBIDDEN) emit('stale')
}

async function confirmTransition() {
  if (isSaving.value || !isOpen.value) return
  fieldErrors.value = findNoteErrors(noteForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  const transitionName = props.transitionAction
  isSaving.value = true
  try {
    const transitionResponse = await runTransition(buildNotePayload(noteForm.value))
    toast.success(TRANSITION_SUCCESS_MESSAGES[transitionName])
    emit('saved', transitionResponse?.performance_review)
  } catch (error) {
    applyTransitionError(error)
  } finally {
    isSaving.value = false
  }
}

watch(isOpen, (isNowOpen) => {
  if (!isNowOpen) return
  noteForm.value = { note: '' }
  fieldErrors.value = {}
})
</script>

<template>
  <Modal :is-open="isOpen" :title="modalTitle" @close="closeModal">
    <form :id="FORM_ID" novalidate @submit.prevent="confirmTransition">
      <label :for="NOTE_ID" class="mb-1 block text-sm font-semibold text-ink">Note <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="NOTE_ID"
        v-model="noteForm.note"
        rows="3"
        :maxlength="NOTE_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isSaving"
        :aria-invalid="Boolean(fieldErrors.note)"
      ></textarea>
      <p v-if="fieldErrors.note" class="mt-1 text-xs text-danger">{{ fieldErrors.note[0] }}</p>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : modalTitle }}
      </button>
    </template>
  </Modal>
</template>
