<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import LoanAdjustmentFormFields from '@/components/LoanAdjustmentFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { createLoanAdjustment } from '@/services/employeeLoanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  buildAdjustmentPayload,
  createAdjustmentForm,
  findAdjustmentErrors,
} from '@/utils/employeeLoanForm.js'

const FORM_ID = 'loan-adjustment-form'
const MODAL_TITLE = 'Adjust loan balance'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not record the adjustment.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Adjustment recorded.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  loan: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createAdjustmentForm())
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
  formValues.value = createAdjustmentForm()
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
  const isStaleLoan = status === HTTP_NOT_FOUND || (status === HTTP_UNPROCESSABLE_ENTITY && !validationErrors)
  if (!isStaleLoan) return
  // the loan is no longer active or is gone: reload the list behind the modal
  emit('saved')
}

async function saveAdjustment() {
  if (isSaving.value || props.loan === null) return
  fieldErrors.value = findAdjustmentErrors(formValues.value, props.loan.balance)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createLoanAdjustment(props.loan.id, buildAdjustmentPayload(formValues.value))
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
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveAdjustment">
      <LoanAdjustmentFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :balance-text="loan?.balance ?? ''"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Record adjustment' }}
      </button>
    </template>
  </Modal>
</template>
