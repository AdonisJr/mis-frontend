<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import TimeCorrectionFormFields from '@/components/TimeCorrectionFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createMyTimeCorrection } from '@/services/meService.js'
import { createTimeCorrection } from '@/services/timeCorrectionService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  buildCorrectionPayload,
  createEmptyCorrectionForm,
  findCorrectionFormErrors,
} from '@/utils/timeCorrectionForm.js'
import { omitEmployeeId } from '@/utils/selfServiceForm.js'

const FORM_ID = 'time-correction-form'
const MODAL_TITLE = 'Add correction'
const HTTP_UNPROCESSABLE_ENTITY = 422

const SAVE_FAILED_MESSAGE = 'Could not save the correction.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Correction entered. It now waits for approval.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employeeOptions: { type: Array, default: () => [] },
  employeeId: { type: Number, default: null },
  isSelfService: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyCorrectionForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isEmployeeFixed = computed(() => props.employeeId !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  const employeeIdText = props.employeeId === null ? '' : String(props.employeeId)
  formValues.value = { ...createEmptyCorrectionForm(getManilaTodayIso(new Date())), employee_id: employeeIdText }
  fieldErrors.value = {}
  isSaving.value = false
}

function submitRequest(requestPayload) {
  if (props.isSelfService) return createMyTimeCorrection(omitEmployeeId(requestPayload))
  return createTimeCorrection(requestPayload)
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors
  if (!isInvalid) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = validationErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

async function saveCorrection() {
  if (isSaving.value) return
  const todayIso = getManilaTodayIso(new Date())
  fieldErrors.value = findCorrectionFormErrors(formValues.value, todayIso)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await submitRequest(buildCorrectionPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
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
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveCorrection">
      <TimeCorrectionFormFields
        v-model="formValues"
        :employee-options="employeeOptions"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        :is-employee-fixed="isEmployeeFixed"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
