<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import EmployeeLoanFormFields from '@/components/EmployeeLoanFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { createEmployeeLoan, updateEmployeeLoan } from '@/services/employeeLoanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  buildFormFromLoan,
  buildLoanPayload,
  createEmptyLoanForm,
  findLoanFormErrors,
} from '@/utils/employeeLoanForm.js'

const FORM_ID = 'employee-loan-form'
const ADD_TITLE = 'Add loan'
const EDIT_TITLE = 'Edit loan'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not save the loan.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Loan added.'
const UPDATE_SUCCESS_MESSAGE = 'Loan updated.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employeeId: { type: Number, required: true },
  loan: { type: Object, default: null },
  typeOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyLoanForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isCreating = computed(() => props.loan === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  const todayIso = getManilaTodayIso(new Date())
  formValues.value = isCreating.value ? createEmptyLoanForm(todayIso) : buildFormFromLoan(props.loan)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function submitForm() {
  const payload = buildLoanPayload(formValues.value)
  if (!isCreating.value) return updateEmployeeLoan(props.loan.id, payload)
  return createEmployeeLoan(props.employeeId, payload)
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  const isStaleLoan = status === HTTP_NOT_FOUND || (status === HTTP_UNPROCESSABLE_ENTITY && !validationErrors)
  if (!isStaleLoan) return
  // no longer editable or gone: reload the list behind the modal
  emit('saved')
}

async function saveLoan() {
  if (isSaving.value) return
  fieldErrors.value = findLoanFormErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    await submitForm()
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
  <Modal :is-open="isOpen" :title="formTitle" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveLoan">
      <EmployeeLoanFormFields v-model="formValues" :field-errors="fieldErrors" :type-options="typeOptions" :is-disabled="isSaving" />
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
