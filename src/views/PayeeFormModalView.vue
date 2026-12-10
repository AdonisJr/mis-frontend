<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayeeFormFields from '@/components/PayeeFormFields.vue'
import { fetchAllAccounts } from '@/services/accountService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createPayee, updatePayee } from '@/services/payeeService.js'
import { PAYEE_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildFormFromPayee,
  buildPayeePayload,
  createEmptyPayeeForm,
  findPayeeFormErrors,
  listDefaultExpenseAccountOptions,
} from '@/utils/payeeForm.js'

const FORM_ID = 'payee-form'
const ADD_TITLE = 'Add payee'
const EDIT_TITLE = 'Edit payee'
const HTTP_NOT_FOUND = 404
const ACCOUNT_FILTER = Object.freeze({ status: 'active', type: 'expense' })

const OPTIONS_FAILED_MESSAGE = 'Could not load the expense accounts.'
const SAVE_FAILED_MESSAGE = 'Could not save the payee.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Payee saved.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  payee: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyPayeeForm())
const fieldErrors = ref({})
const expenseAccounts = ref([])
const isOptionsLoading = ref(false)
const isSaving = ref(false)
let optionsRequestId = 0

const toast = useToast()

const isCreating = computed(() => props.payee === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))
const isBusy = computed(() => isOptionsLoading.value || isSaving.value)
const accountOptions = computed(() => listDefaultExpenseAccountOptions(expenseAccounts.value, props.payee?.default_expense_account))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadAccountOptions() {
  const requestId = ++optionsRequestId
  isOptionsLoading.value = true
  try {
    const accountResponse = await fetchAllAccounts(ACCOUNT_FILTER)
    if (requestId !== optionsRequestId) return
    expenseAccounts.value = accountResponse?.accounts ?? []
  } catch (error) {
    if (requestId !== optionsRequestId) return
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  } finally {
    if (requestId === optionsRequestId) isOptionsLoading.value = false
  }
}

function resetModal() {
  formValues.value = buildFormFromPayee(props.payee)
  fieldErrors.value = {}
  isSaving.value = false
  loadAccountOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function updateFormValues(nextFormValues) {
  formValues.value = nextFormValues
}

function submitPayeeForm() {
  const payeePayload = buildPayeePayload(formValues.value)
  if (!isCreating.value) return updatePayee(props.payee.id, payeePayload)
  return createPayee(payeePayload)
}

function applySaveError(error) {
  if (error.response?.status === HTTP_NOT_FOUND) {
    toastRequestError(error, SAVE_FAILED_MESSAGE)
    emit('saved')
    emit('close')
    return
  }
  const routedError = routeValidationError(error, PAYEE_ERROR_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) toast.error(routedError.message || SAVE_FAILED_MESSAGE)
  else if (Object.keys(routedError.fieldErrors).length === 0) toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (routedError.shouldReload) emit('saved')
}

async function savePayee() {
  if (isBusy.value) return
  fieldErrors.value = findPayeeFormErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await submitPayeeForm()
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
    if (isNowOpen) {
      resetModal()
      return
    }
    // a load still in flight belongs to the closed modal
    optionsRequestId += 1
    isOptionsLoading.value = false
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="formTitle" @close="closeModal">
    <form :id="FORM_ID" novalidate @submit.prevent="savePayee">
      <PayeeFormFields
        :model-value="formValues"
        :account-options="accountOptions"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        @update:model-value="updateFormValues"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
