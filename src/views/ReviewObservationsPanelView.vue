<script setup>
import { computed, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import ReviewObservationFormFields from '@/components/ReviewObservationFormFields.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import * as hrReviewApi from '@/services/performanceService.js'
import * as queueReviewApi from '@/services/reviewQueueService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  OBSERVATION_COLUMNS,
  REVIEW_SCOPE_HR,
  REVIEW_SCOPE_QUEUE,
  buildObservationRows,
  listReviewActions,
} from '@/utils/performanceReviewDisplay.js'
import {
  OBSERVATION_FIELD_KEYS,
  buildFormFromObservation,
  buildObservationPayload,
  createObservationForm,
  findObservationErrors,
} from '@/utils/reviewNotesForm.js'

const REVIEW_APIS = Object.freeze({ [REVIEW_SCOPE_HR]: hrReviewApi, [REVIEW_SCOPE_QUEUE]: queueReviewApi })
const ACTION_OBSERVE = 'observe'
const ROW_KEY = 'id'
const FORM_ID = 'review-observation-form'
const EMPTY_TEXT = 'No classroom observations yet.'
const DELETE_TITLE = 'Delete observation'
const DELETE_MESSAGE = 'Delete this classroom observation? This cannot be undone.'
const SAVE_FAILED_MESSAGE = 'Could not save the observation.'
const DELETE_FAILED_MESSAGE = 'Could not delete the observation.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Observation saved.'
const DELETE_SUCCESS_MESSAGE = 'Observation deleted.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  review: { type: Object, required: true },
  reviewScope: { type: String, required: true },
})

const emit = defineEmits(['saved', 'stale'])

const isFormOpen = ref(false)
const editingObservation = ref(null)
const observationForm = ref(createObservationForm(''))
const fieldErrors = ref({})
const deletingObservation = ref(null)
const isBusy = ref(false)

const toast = useToast()

const canObserve = computed(() => listReviewActions(props.review, props.reviewScope).includes(ACTION_OBSERVE))
const rows = computed(() => buildObservationRows(props.review.observations))
const formTitle = computed(() => (editingObservation.value === null ? 'Add observation' : 'Edit observation'))
const isDeleteOpen = computed(() => deletingObservation.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function findObservation(row) {
  return props.review.observations.find((observation) => observation.id === row.id) ?? null
}

function openForm(observation) {
  editingObservation.value = observation
  observationForm.value = observation === null ? createObservationForm(getManilaTodayIso(new Date())) : buildFormFromObservation(observation)
  fieldErrors.value = {}
  isFormOpen.value = true
}

function closeForm() {
  if (isBusy.value) return
  isFormOpen.value = false
}

function applyWriteError(error, fallbackMessage) {
  const routedError = routeValidationError(error, OBSERVATION_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || fallbackMessage)
    isFormOpen.value = false
    return emit('stale')
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, fallbackMessage)
  if (error.response?.status === HTTP_FORBIDDEN) emit('stale')
}

function submitObservation() {
  const reviewApi = REVIEW_APIS[props.reviewScope]
  const observationPayload = buildObservationPayload(observationForm.value)
  if (editingObservation.value === null) return reviewApi.createReviewObservation(props.review.id, observationPayload)
  return reviewApi.updateReviewObservation(editingObservation.value.id, observationPayload)
}

async function saveObservation() {
  if (isBusy.value || !canObserve.value) return
  fieldErrors.value = findObservationErrors(observationForm.value, getManilaTodayIso(new Date()))
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  isBusy.value = true
  try {
    const saveResponse = await submitObservation()
    toast.success(SAVE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    emit('saved', saveResponse?.performance_review)
  } catch (error) {
    applyWriteError(error, SAVE_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
  }
}

async function confirmDelete() {
  if (isBusy.value || deletingObservation.value === null) return
  isBusy.value = true
  try {
    const deleteResponse = await REVIEW_APIS[props.reviewScope].deleteReviewObservation(deletingObservation.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    deletingObservation.value = null
    emit('saved', deleteResponse?.performance_review)
  } catch (error) {
    deletingObservation.value = null
    applyWriteError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
  }
}

function cancelDelete() {
  if (isBusy.value) return
  deletingObservation.value = null
}
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Classroom observations</h2>
      <button v-if="canObserve" type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" />
        Add observation
      </button>
    </div>
    <DataTable :columns="OBSERVATION_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT">
      <template v-if="canObserve" #actions="{ row }">
        <div class="flex justify-end gap-2">
          <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="`Edit observation of ${row.observed_on}`" @click="openForm(findObservation(row))">
            <Pencil :size="16" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :aria-label="`Delete observation of ${row.observed_on}`"
            @click="deletingObservation = findObservation(row)"
          >
            <Trash2 :size="16" aria-hidden="true" />
            Delete
          </button>
        </div>
      </template>
    </DataTable>
  </section>

  <Modal :is-open="isFormOpen" :title="formTitle" @close="closeForm">
    <form :id="FORM_ID" novalidate @submit.prevent="saveObservation">
      <ReviewObservationFormFields v-model="observationForm" :field-errors="fieldErrors" id-prefix="review-observation" :is-disabled="isBusy" />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="closeForm">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy">{{ isBusy ? 'Saving…' : 'Save' }}</button>
    </template>
  </Modal>
  <ConfirmDialog
    :is-open="isDeleteOpen"
    :title="DELETE_TITLE"
    :message="DELETE_MESSAGE"
    confirm-label="Delete"
    is-destructive
    :is-loading="isBusy"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
