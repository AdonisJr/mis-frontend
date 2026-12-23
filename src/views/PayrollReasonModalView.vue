<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayrollReasonFields from '@/components/PayrollReasonFields.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { cancelPayrollRun, createPayrollExclusion } from '@/services/payrollRunService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildCancelPayload,
  buildExclusionPayload,
  createReasonForm,
  findExclusionErrors,
} from '@/utils/payrollRunForm.js'
import { findRequestReasonErrors } from '@/utils/timeCorrectionForm.js'

const FORM_ID = 'payroll-reason-form'
const MODE_CANCEL = 'cancel'
const MODE_EXCLUDE = 'exclude'
// the keys this modal can show next to a field; any other 422 key closes the modal and reloads the run
const FORM_FIELD_KEYS = Object.freeze(['employee_id', 'reason'])
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const MODE_TEXT = Object.freeze({
  cancel: {
    title: 'Cancel payroll run',
    note: 'Give the reason for cancelling this run.',
    dismissLabel: 'Keep run',
    submitLabel: 'Cancel run',
    busyLabel: 'Cancelling…',
    successMessage: 'Run cancelled.',
    failedMessage: 'Could not cancel the payroll run.',
  },
  exclude: {
    title: 'Exclude employee',
    note: 'An excluded employee is paid through an off-cycle run.',
    dismissLabel: 'Cancel',
    submitLabel: 'Exclude',
    busyLabel: 'Saving…',
    successMessage: 'Employee excluded.',
    failedMessage: 'Could not exclude the employee.',
  },
})

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  mode: { type: String, default: MODE_CANCEL },
  runId: { type: Number, default: null },
  employeeId: { type: String, default: '' },
  employeeOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const toast = useToast()

const formValues = ref(createReasonForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const isExcluding = computed(() => props.mode === MODE_EXCLUDE)
const modeText = computed(() => MODE_TEXT[props.mode] ?? MODE_TEXT[MODE_CANCEL])

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = createReasonForm(props.employeeId)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  if (routedError.shouldReload) {
    toast.error(routedError.message || modeText.value.failedMessage)
    emit('stale')
    return
  }
  if (Object.keys(routedError.fieldErrors).length === 0) return toastRequestError(error, modeText.value.failedMessage)
  fieldErrors.value = routedError.fieldErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

function findFormErrors() {
  return isExcluding.value ? findExclusionErrors(formValues.value) : findRequestReasonErrors(formValues.value)
}

function sendReason() {
  if (isExcluding.value) return createPayrollExclusion(props.runId, buildExclusionPayload(formValues.value))
  return cancelPayrollRun(props.runId, buildCancelPayload(formValues.value))
}

async function saveReason() {
  if (isSaving.value) return
  fieldErrors.value = findFormErrors()
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await sendReason()
    toast.success(modeText.value.successMessage)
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
  <Modal :is-open="isOpen" :title="modeText.title" @close="closeModal">
    <p class="mb-4 text-sm text-ink-muted">{{ modeText.note }}</p>
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveReason">
      <PayrollReasonFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :employee-options="employeeOptions"
        :has-employee="isExcluding"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">{{ modeText.dismissLabel }}</button>
      <button type="submit" :form="FORM_ID" :class="isExcluding ? PRIMARY_BUTTON_CLASS : DESTRUCTIVE_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? modeText.busyLabel : modeText.submitLabel }}
      </button>
    </template>
  </Modal>
</template>
