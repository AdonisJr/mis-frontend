<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { reopenAccountingPeriod, undoYearEndClose } from '@/services/accountingPeriodService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  REASON_ACTION_REOPEN,
  REASON_ACTION_UNDO,
  REASON_ERROR_KEYS,
  buildReasonPayload,
  findReasonError,
} from '@/utils/accountingPeriodForm.js'
import { REASON_MAX_LENGTH } from '@/utils/closeoutForm.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'period-reason-form'
const REASON_ID = 'period-reason'
const REASON_ERROR_ID = 'period-reason-error'
const REASON_LABEL = 'Reason'
const CANCEL_LABEL = 'Cancel'
const SUBMITTING_LABEL = 'Saving…'
const SUBMIT_FAILED_MESSAGE = 'Could not save the change.'

const REASON_SUBMITTERS = Object.freeze({
  [REASON_ACTION_REOPEN]: reopenAccountingPeriod,
  [REASON_ACTION_UNDO]: undoYearEndClose,
})

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  reasonAction: { type: Object, default: null },
})

const emit = defineEmits(['close', 'changed'])

const reasonText = ref('')
const reasonError = ref('')
const isSubmitting = ref(false)

const toast = useToast()

const isUndo = computed(() => props.reasonAction?.kind === REASON_ACTION_UNDO)
const submitButtonClass = computed(() => (isUndo.value ? DESTRUCTIVE_BUTTON_CLASS : PRIMARY_BUTTON_CLASS))

function resetModal() {
  reasonText.value = ''
  reasonError.value = ''
  isSubmitting.value = false
}

function closeModal() {
  if (isSubmitting.value) return
  emit('close')
}

function toastRequestError(error) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? SUBMIT_FAILED_MESSAGE)
}

function applySubmitError(error) {
  const routedError = routeValidationError(error, REASON_ERROR_KEYS)
  if (routedError.fieldErrors.reason) {
    reasonError.value = routedError.fieldErrors.reason[0]
    return
  }
  if (!routedError.shouldReload) return toastRequestError(error)
  toast.error(routedError.message || SUBMIT_FAILED_MESSAGE)
  emit('changed', null)
}

async function submitReason() {
  if (isSubmitting.value || !props.reasonAction) return
  reasonError.value = findReasonError(reasonText.value)
  if (reasonError.value !== '') return
  isSubmitting.value = true
  try {
    const submitReasonRequest = REASON_SUBMITTERS[props.reasonAction.kind]
    const reasonResponse = await submitReasonRequest(buildReasonPayload(props.reasonAction, reasonText.value))
    toast.success(props.reasonAction.successMessage)
    emit('changed', reasonResponse.accounting_year)
  } catch (error) {
    applySubmitError(error)
  } finally {
    isSubmitting.value = false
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
  <Modal :is-open="isOpen" :title="reasonAction?.title ?? ''" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="submitReason">
      <p class="text-sm text-ink">{{ reasonAction?.prompt }}</p>
      <div>
        <label :for="REASON_ID" class="mb-1 block text-sm font-semibold text-ink">{{ REASON_LABEL }}</label>
        <textarea
          :id="REASON_ID"
          v-model="reasonText"
          rows="3"
          required
          :maxlength="REASON_MAX_LENGTH"
          class="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page"
          :disabled="isSubmitting"
          :aria-invalid="reasonError !== ''"
          :aria-describedby="reasonError !== '' ? REASON_ERROR_ID : undefined"
        ></textarea>
        <p v-if="reasonError !== ''" :id="REASON_ERROR_ID" role="alert" class="mt-1 text-xs text-danger">
          {{ reasonError }}
        </p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSubmitting" @click="closeModal">{{ CANCEL_LABEL }}</button>
      <button type="submit" :form="FORM_ID" :class="submitButtonClass" :disabled="isSubmitting">
        {{ isSubmitting ? SUBMITTING_LABEL : reasonAction?.confirmLabel }}
      </button>
    </template>
  </Modal>
</template>
