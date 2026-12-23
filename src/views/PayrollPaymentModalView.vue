<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayrollPaymentFormFields from '@/components/PayrollPaymentFormFields.vue'
import { BANK_ACCOUNT_PICKER_ROLES } from '@/routeRoles.js'
import { fetchAllAccounts } from '@/services/accountService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { recordPayrollLinePayment, recordPayrollRunPayment } from '@/services/payrollRunService.js'
import { fetchPostingMappings } from '@/services/postingSettingsService.js'
import { useAuthStore } from '@/stores/authStore.js'
import { findDefaultBankAccountId } from '@/utils/bankDepositDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { listSourceAccounts } from '@/utils/disbursementVoucherForm.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { listAccountOptions } from '@/utils/journalEntryDisplay.js'
import {
  applyDefaultPaymentAccount,
  buildLinePaymentPayload,
  buildPaymentPayload,
  createPaymentForm,
  findPaymentFormErrors,
} from '@/utils/payrollPaymentForm.js'
import { RUN_STATUS_PAID } from '@/utils/payrollRunDisplay.js'

const FORM_ID = 'payroll-payment-form'
// the keys this modal can show next to a field; any other 422 key closes the modal and reloads the run
const FORM_FIELD_KEYS = Object.freeze(['payment_date', 'bank_account_id', 'bank_reference'])
const RUN_TITLE = 'Record payment'
const RUN_NOTE = 'Marks every employee with net pay who is not paid yet.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the bank accounts.'
const SAVE_FAILED_MESSAGE = 'Could not record the payment.'
const PAID_MESSAGE = 'Payment recorded. The run is now paid.'
const RECORDED_MESSAGE = 'Payment recorded.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  run: { type: Object, default: null },
  lineRow: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const toast = useToast()
const authStore = useAuthStore()

const paymentForm = ref(createPaymentForm(null, ''))
const fieldErrors = ref({})
const accountOptions = ref([])
const isSaving = ref(false)
const isLoadingOptions = ref(false)
let optionsRequestId = 0

const isAccountPickerShown = computed(() => authStore.hasAnyRole(BANK_ACCOUNT_PICKER_ROLES))
const isLineMode = computed(() => props.lineRow !== null)
const modalTitle = computed(() => (isLineMode.value ? `Mark ${props.lineRow.employeeName} paid` : RUN_TITLE))
const isBusy = computed(() => isSaving.value || isLoadingOptions.value)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadAccountOptions() {
  const requestId = ++optionsRequestId
  isLoadingOptions.value = true
  try {
    const [accountResponse, mappingResponse] = await Promise.all([
      fetchAllAccounts({ status: 'active', type: 'asset' }),
      fetchPostingMappings(),
    ])
    if (requestId !== optionsRequestId) return
    accountOptions.value = listAccountOptions(listSourceAccounts(accountResponse?.accounts))
    const defaultAccountId = findDefaultBankAccountId(mappingResponse?.posting_mappings)
    paymentForm.value = applyDefaultPaymentAccount(paymentForm.value, defaultAccountId)
  } catch (error) {
    if (requestId !== optionsRequestId) return
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  } finally {
    if (requestId === optionsRequestId) isLoadingOptions.value = false
  }
}

function resetModal() {
  paymentForm.value = createPaymentForm(props.run, toIsoDate(new Date()))
  fieldErrors.value = {}
  accountOptions.value = []
  isSaving.value = false
  if (isAccountPickerShown.value) loadAccountOptions()
}

function closeModal() {
  if (isSaving.value) return
  optionsRequestId++
  isLoadingOptions.value = false
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    emit('stale')
    return
  }
  if (Object.keys(routedError.fieldErrors).length === 0) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = routedError.fieldErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

function sendPayment() {
  if (isLineMode.value) return recordPayrollLinePayment(props.run.id, buildLinePaymentPayload(paymentForm.value, [props.lineRow.id]))
  return recordPayrollRunPayment(props.run.id, buildPaymentPayload(paymentForm.value))
}

async function savePayment() {
  if (isBusy.value || props.run === null) return
  fieldErrors.value = findPaymentFormErrors(paymentForm.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const paymentResponse = await sendPayment()
    toast.success(paymentResponse?.payroll_run?.status === RUN_STATUS_PAID ? PAID_MESSAGE : RECORDED_MESSAGE)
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
  <Modal :is-open="isOpen" :title="modalTitle" size="md" @close="closeModal">
    <p v-if="!isLineMode" class="mb-4 text-sm text-ink-muted">{{ RUN_NOTE }}</p>
    <form :id="FORM_ID" novalidate @submit.prevent="savePayment">
      <PayrollPaymentFormFields
        v-model="paymentForm"
        :field-errors="fieldErrors"
        :account-options="accountOptions"
        :is-account-picker-shown="isAccountPickerShown"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
