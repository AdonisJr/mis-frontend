<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ApplicantFormFields from '@/components/ApplicantFormFields.vue'
import DuplicateApplicantNotice from '@/components/DuplicateApplicantNotice.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createApplicant, updateApplicant } from '@/services/recruitmentService.js'
import { buildDuplicateWarningItems, formatResumeText } from '@/utils/applicantDisplay.js'
import {
  APPLICANT_FIELD_KEYS,
  buildApplicantPayload,
  buildFormFromApplicant,
  findApplicantErrors,
} from '@/utils/applicantForm.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'applicant-form'
const ADD_TITLE = 'Add applicant'
const EDIT_TITLE = 'Edit applicant'
const SAVED_TITLE = 'Saved — possible duplicates'
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not save the applicant.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Applicant added.'
const UPDATE_SUCCESS_MESSAGE = 'Applicant updated.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  applicant: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const formValues = ref(buildFormFromApplicant(null))
const fieldErrors = ref({})
const warningItems = ref([])
const isSaving = ref(false)

const toast = useToast()

const isCreating = computed(() => props.applicant === null)
const isShowingWarnings = computed(() => warningItems.value.length > 0)
const formTitle = computed(() => {
  if (isShowingWarnings.value) return SAVED_TITLE
  return isCreating.value ? ADD_TITLE : EDIT_TITLE
})
const currentResumeText = computed(() => formatResumeText(props.applicant))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = buildFormFromApplicant(props.applicant)
  fieldErrors.value = {}
  warningItems.value = []
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function submitApplicant() {
  const applicantPayload = buildApplicantPayload(formValues.value)
  if (!isCreating.value) return updateApplicant(props.applicant.id, applicantPayload)
  return createApplicant(applicantPayload)
}

function finishStale() {
  emit('stale')
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, APPLICANT_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_NOT_FOUND) finishStale()
}

function finishSaved(saveResponse) {
  const duplicateItems = buildDuplicateWarningItems(saveResponse?.duplicate_warnings)
  toast.success(isCreating.value ? CREATE_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
  emit('saved')
  if (duplicateItems.length === 0) return emit('close')
  warningItems.value = duplicateItems
}

async function saveApplicant() {
  if (isSaving.value) return
  fieldErrors.value = findApplicantErrors(formValues.value, getManilaTodayIso(new Date()))
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    finishSaved(await submitApplicant())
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
    <DuplicateApplicantNotice v-if="isShowingWarnings" :warning-items="warningItems" />
    <form v-else :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveApplicant">
      <ApplicantFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :current-resume-text="currentResumeText"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button v-if="isShowingWarnings" type="button" :class="PRIMARY_BUTTON_CLASS" @click="closeModal">Close</button>
      <template v-else>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
        <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
          {{ isSaving ? 'Saving…' : 'Save' }}
        </button>
      </template>
    </template>
  </Modal>
</template>
