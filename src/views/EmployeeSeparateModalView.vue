<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import EmployeeSeparationFields from '@/components/EmployeeSeparationFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { separateHrEmployee } from '@/services/hrEmployeeService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  buildSeparationPayload,
  createSeparationForm,
  findSeparationErrors,
} from '@/utils/employeeSeparationForm.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'

const FORM_ID = 'employee-separate-form'
const MODAL_TITLE = 'Separate employee'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not separate the employee.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SUCCESS_MESSAGE = 'Employee separated.'
const WARNING_TEXT = 'Separation is final. Only documents and contracts can be changed afterwards.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employee: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createSeparationForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = createSeparationForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  const isRowRefusal = status === HTTP_NOT_FOUND || (status === HTTP_UNPROCESSABLE_ENTITY && !validationErrors)
  if (!isRowRefusal) return
  // the employee changed elsewhere: refresh the page behind the modal
  emit('saved')
  emit('close')
}

async function saveSeparation() {
  if (isSaving.value) return
  fieldErrors.value = findSeparationErrors(formValues.value, props.employee?.hire_date)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await separateHrEmployee(props.employee.id, buildSeparationPayload(formValues.value))
    toast.success(SUCCESS_MESSAGE)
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
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveSeparation">
      <p class="text-sm text-ink">{{ formatEmployeeName(employee) }}</p>
      <p class="text-xs text-ink-muted">{{ WARNING_TEXT }}</p>
      <EmployeeSeparationFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving" />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Separate' }}
      </button>
    </template>
  </Modal>
</template>
