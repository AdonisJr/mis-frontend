<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import DisbursementReleaseFields from '@/components/DisbursementReleaseFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { releaseDisbursementVoucher } from '@/services/disbursementVoucherService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { RELEASE_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildReleasePayload,
  buildReleaseRule,
  createReleaseForm,
  findReleaseFormErrors,
} from '@/utils/disbursementReleaseForm.js'
import { formatVoucherNumber, getVoucherMethodLabel } from '@/utils/disbursementVoucherDisplay.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { formatAccountLabel } from '@/utils/journalEntryDisplay.js'

const FORM_ID = 'voucher-release-form'
const MODAL_TITLE = 'Release voucher'
const HTTP_NOT_FOUND = 404

const RELEASE_FAILED_MESSAGE = 'Could not release the voucher.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  voucher: { type: Object, default: null },
})

const emit = defineEmits(['close', 'changed'])

const releaseForm = ref(createReleaseForm(toIsoDate(new Date())))
const fieldErrors = ref({})
const isReleasing = ref(false)

const toast = useToast()

const paymentMethod = computed(() => props.voucher?.payment_method ?? '')
const methodText = computed(() => getVoucherMethodLabel(paymentMethod.value))
const sourceAccountText = computed(() => formatAccountLabel(props.voucher?.source_account))

function resetModal() {
  releaseForm.value = createReleaseForm(toIsoDate(new Date()))
  fieldErrors.value = {}
  isReleasing.value = false
}

function closeModal() {
  if (isReleasing.value) return
  emit('close')
}

function updateReleaseForm(nextReleaseForm) {
  releaseForm.value = nextReleaseForm
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyReleaseError(error) {
  const routedError = routeValidationError(error, RELEASE_ERROR_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) toast.error(routedError.message || RELEASE_FAILED_MESSAGE)
  else if (Object.keys(routedError.fieldErrors).length === 0) toastRequestError(error, RELEASE_FAILED_MESSAGE)
  const status = error.response?.status
  const isGone = status === HTTP_NOT_FOUND || status === HTTP_FORBIDDEN
  if (routedError.shouldReload || isGone) emit('changed', null)
}

async function confirmRelease() {
  if (isReleasing.value || !props.voucher) return
  const todayIso = toIsoDate(new Date())
  fieldErrors.value = findReleaseFormErrors(releaseForm.value, buildReleaseRule(props.voucher, todayIso))
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isReleasing.value = true
  try {
    const releaseResponse = await releaseDisbursementVoucher(
      props.voucher.id,
      buildReleasePayload(releaseForm.value, paymentMethod.value),
    )
    toast.success(`Released ${formatVoucherNumber(releaseResponse?.disbursement_voucher ?? props.voucher)}.`)
    emit('changed', releaseResponse?.disbursement_voucher ?? null)
  } catch (error) {
    applyReleaseError(error)
  } finally {
    isReleasing.value = false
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
    <form :id="FORM_ID" novalidate @submit.prevent="confirmRelease">
      <DisbursementReleaseFields
        :model-value="releaseForm"
        :payment-method="paymentMethod"
        :method-text="methodText"
        :source-account-text="sourceAccountText"
        :field-errors="fieldErrors"
        :is-disabled="isReleasing"
        @update:model-value="updateReleaseForm"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isReleasing" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isReleasing">
        {{ isReleasing ? 'Releasing…' : 'Release' }}
      </button>
    </template>
  </Modal>
</template>
