<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Pencil, Plus, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import InterviewFormFields from '@/components/InterviewFormFields.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  createInterview,
  deleteInterview,
  fetchApplicationInterviews,
  updateInterview,
} from '@/services/recruitmentService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { INTERVIEW_COLUMNS, buildInterviewDeleteMessage, buildInterviewRows } from '@/utils/interviewDisplay.js'
import {
  INTERVIEW_FIELD_KEYS,
  buildFormFromInterview,
  buildInterviewPayload,
  createInterviewForm,
  findInterviewErrors,
} from '@/utils/interviewForm.js'

const ROW_KEY = 'id'
const FORM_ID = 'interview-form'
const EMPTY_TEXT = 'No interviews yet.'
const DELETE_TITLE = 'Delete interview'

const LOAD_FAILED_MESSAGE = 'Could not load the interviews.'
const SAVE_FAILED_MESSAGE = 'Could not save the interview.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Interview saved.'
const DELETE_SUCCESS_MESSAGE = 'Interview deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the interview.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  applicationId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const interviews = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const editingInterview = ref(null)
const formValues = ref(createInterviewForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)
const deletingInterview = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildInterviewRows(interviews.value))
const isDeleteOpen = computed(() => deletingInterview.value !== null)
const deleteMessage = computed(() => buildInterviewDeleteMessage(deletingInterview.value))
const formTitle = computed(() => (editingInterview.value === null ? 'Add interview' : 'Edit interview'))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadInterviews() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchApplicationInterviews(props.applicationId)
    if (requestId !== listRequestId) return
    interviews.value = listResponse?.interviews ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function openForm(interview) {
  editingInterview.value = interview
  formValues.value = interview ? buildFormFromInterview(interview) : createInterviewForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
  isFormOpen.value = true
}

function findInterview(row) {
  return interviews.value.find((interview) => interview.id === row.id) ?? null
}

function closeForm() {
  if (isSaving.value) return
  isFormOpen.value = false
}

function submitInterview() {
  const interviewPayload = buildInterviewPayload(formValues.value)
  if (editingInterview.value !== null) return updateInterview(editingInterview.value.id, interviewPayload)
  return createInterview(props.applicationId, interviewPayload)
}

function applySaveError(error) {
  const routedError = routeValidationError(error, INTERVIEW_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    isFormOpen.value = false
    return loadInterviews()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveInterview() {
  if (isSaving.value) return
  fieldErrors.value = findInterviewErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  isSaving.value = true
  try {
    await submitInterview()
    toast.success(SAVE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadInterviews()
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingInterview.value = null
}

async function confirmDelete() {
  if (isDeleting.value || deletingInterview.value === null) return
  isDeleting.value = true
  try {
    await deleteInterview(deletingInterview.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    const routedError = routeValidationError(error, NO_ERROR_KEYS)
    if (routedError.shouldReload) toast.error(routedError.message || DELETE_FAILED_MESSAGE)
    else toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingInterview.value = null
    loadInterviews()
  }
}

onMounted(loadInterviews)
</script>

<template>
  <div class="rounded-md border border-line">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h3 class="text-sm font-bold text-ink">Interviews</h3>
      <button v-if="!isReadOnly" type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" />
        Add interview
      </button>
    </div>
    <DataTable :columns="INTERVIEW_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template v-if="!isReadOnly" #actions="{ row }">
        <div class="flex justify-end gap-2">
          <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="`Edit interview ${row.schedule}`" @click="openForm(findInterview(row))">
            <Pencil :size="16" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :aria-label="`Delete interview ${row.schedule}`"
            @click="deletingInterview = findInterview(row)"
          >
            <Trash2 :size="16" aria-hidden="true" />
            Delete
          </button>
        </div>
      </template>
    </DataTable>
  </div>

  <Modal :is-open="isFormOpen" :title="formTitle" @close="closeForm">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveInterview">
      <InterviewFormFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving" />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeForm">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="isDeleteOpen"
    :title="DELETE_TITLE"
    :message="deleteMessage"
    confirm-label="Delete"
    is-destructive
    :is-loading="isDeleting"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
