<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import JobOpeningFormFields from '@/components/JobOpeningFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPositions } from '@/services/positionService.js'
import { createJobOpening, updateJobOpening } from '@/services/recruitmentService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  JOB_OPENING_FIELD_KEYS,
  buildFormFromJobOpening,
  buildJobOpeningPayload,
  findJobOpeningErrors,
} from '@/utils/jobOpeningForm.js'

const FORM_ID = 'job-opening-form'
const ADD_TITLE = 'Add job opening'
const EDIT_TITLE = 'Edit job opening'
const ACTIVE_STATUS = 'active'
const HTTP_NOT_FOUND = 404

const OPTIONS_FAILED_MESSAGE = 'Could not load the positions and departments.'
const SAVE_FAILED_MESSAGE = 'Could not save the job opening.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Job opening added.'
const UPDATE_SUCCESS_MESSAGE = 'Job opening updated.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  opening: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(buildFormFromJobOpening(null))
const fieldErrors = ref({})
const positions = ref([])
const departments = ref([])
const isSaving = ref(false)
let optionsRequestId = 0

const toast = useToast()

const isCreating = computed(() => props.opening === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))
const positionOptions = computed(() =>
  appendOwnChoice(
    positions.value.map((position) => ({ value: String(position.id), label: position.title })),
    toChoice(props.opening?.position?.id, props.opening?.position?.title),
  ),
)
const departmentOptions = computed(() =>
  appendOwnChoice(
    departments.value.map((department) => ({ value: String(department.id), label: department.name })),
    toChoice(props.opening?.department?.id, props.opening?.department?.name),
  ),
)

function toChoice(choiceId, choiceLabel) {
  return choiceId === undefined ? null : { value: String(choiceId), label: choiceLabel }
}

// the opening's own inactive position or department stays selectable
function appendOwnChoice(activeChoices, ownChoice) {
  if (ownChoice === null || activeChoices.some((choice) => choice.value === ownChoice.value)) return activeChoices
  return [...activeChoices, ownChoice]
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOptions() {
  const requestId = ++optionsRequestId
  try {
    const [positionResponse, departmentResponse] = await Promise.all([
      fetchAllPositions({ status: ACTIVE_STATUS }),
      fetchAllDepartments({ status: ACTIVE_STATUS }),
    ])
    if (requestId !== optionsRequestId) return
    positions.value = positionResponse?.positions ?? []
    departments.value = departmentResponse?.departments ?? []
  } catch (error) {
    if (requestId === optionsRequestId) toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function resetModal() {
  formValues.value = buildFormFromJobOpening(props.opening)
  fieldErrors.value = {}
  isSaving.value = false
  loadOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function submitOpening() {
  const openingPayload = buildJobOpeningPayload(formValues.value)
  if (!isCreating.value) return updateJobOpening(props.opening.id, openingPayload)
  return createJobOpening(openingPayload)
}

function finishStale() {
  emit('saved')
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, JOB_OPENING_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_NOT_FOUND) finishStale()
}

async function saveOpening() {
  if (isSaving.value) return
  fieldErrors.value = findJobOpeningErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    await submitOpening()
    toast.success(wasCreating ? CREATE_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
    emit('saved')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) resetModal()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="formTitle" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveOpening">
      <JobOpeningFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :position-options="positionOptions"
        :department-options="departmentOptions"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
