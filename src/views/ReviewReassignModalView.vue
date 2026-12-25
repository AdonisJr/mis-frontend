<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { reassignReviewer } from '@/services/performanceService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { REASSIGN_FIELD_KEYS, buildReviewerOptions } from '@/utils/performanceReviewForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

const FORM_ID = 'review-reassign-form'
const SELECT_ID = 'review-reassign-reviewer'
const ACTIVE_STATUS = 'active'
const OPTIONS_FAILED_MESSAGE = 'Could not load the department heads.'
const SAVE_FAILED_MESSAGE = 'Could not reassign the reviewer.'
const SAVE_SUCCESS_MESSAGE = 'Reviewer reassigned.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  review: { type: Object, default: null },
})

const emit = defineEmits(['saved', 'close', 'stale'])

const departments = ref([])
const reviewerId = ref('')
const fieldErrors = ref({})
const isSaving = ref(false)
const isLoadingOptions = ref(false)
let optionsRequestId = 0

const toast = useToast()

const isOpen = computed(() => props.review !== null)
const reviewerOptions = computed(() => buildReviewerOptions(departments.value, props.review?.employee?.id))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDepartments() {
  const requestId = ++optionsRequestId
  isLoadingOptions.value = true
  try {
    const departmentResponse = await fetchAllDepartments({ status: ACTIVE_STATUS })
    if (requestId !== optionsRequestId) return
    departments.value = departmentResponse?.departments ?? []
  } catch (error) {
    if (requestId === optionsRequestId) toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  } finally {
    if (requestId === optionsRequestId) isLoadingOptions.value = false
  }
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, REASSIGN_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    emit('stale')
    return emit('close')
  }
  if (Object.keys(routedError.fieldErrors).length === 0) toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveReviewer() {
  if (isSaving.value || props.review === null) return
  isSaving.value = true
  try {
    const saveResponse = await reassignReviewer(props.review.id, toRecordId(reviewerId.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved', saveResponse?.performance_review)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.review,
  (nextReview) => {
    if (nextReview === null) return
    reviewerId.value = toIdText(nextReview.reviewer?.id)
    fieldErrors.value = {}
    loadDepartments()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" title="Reassign reviewer" @close="closeModal">
    <form :id="FORM_ID" novalidate @submit.prevent="saveReviewer">
      <label :for="SELECT_ID" class="mb-1 block text-sm font-semibold text-ink">Reviewer</label>
      <select
        :id="SELECT_ID"
        v-model="reviewerId"
        :class="INPUT_CLASS"
        :disabled="isSaving || isLoadingOptions"
        :aria-invalid="Boolean(fieldErrors.reviewer_employee_id)"
      >
        <option v-for="option in reviewerOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
      <p v-if="fieldErrors.reviewer_employee_id" class="mt-1 text-xs text-danger">{{ fieldErrors.reviewer_employee_id[0] }}</p>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoadingOptions">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
