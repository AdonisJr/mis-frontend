<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { reopenCloseout } from '@/services/closeoutService.js'
import { REASON_MAX_LENGTH, findReopenReasonError } from '@/utils/closeoutForm.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'

const FORM_ID = 'closeout-reopen-form'
const REASON_ID = 'closeout-reopen-reason'
const REASON_ERROR_ID = 'closeout-reopen-reason-error'
const MODAL_TITLE = 'Reopen day-end'
const REASON_LABEL = 'Reason'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404
const REASON_FIELD = 'reason'
const STATUS_FIELD = 'status'

const REOPEN_SUCCESS_MESSAGE = 'Closeout reopened.'
const REOPEN_FAILED_MESSAGE = 'Could not reopen the closeout.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  closeout: { type: Object, default: null },
})

const emit = defineEmits(['close', 'changed'])

const reasonText = ref('')
const reasonError = ref('')
const isReopening = ref(false)

const toast = useToast()

const promptText = computed(() => {
  if (!props.closeout) return ''
  const dateText = formatDisplayDate(props.closeout.business_date)
  return `Reopen the day-end for ${dateText}? The cashier can then recount and submit it again.`
})

function resetModal() {
  reasonText.value = ''
  reasonError.value = ''
  isReopening.value = false
}

function closeModal() {
  if (isReopening.value) return
  emit('close')
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyReopenError(error) {
  const status = error.response?.status
  const serverErrors = error.response?.data?.errors
  const isUnprocessable = status === HTTP_UNPROCESSABLE_ENTITY
  if (isUnprocessable && serverErrors?.[REASON_FIELD]) reasonError.value = serverErrors[REASON_FIELD][0]
  toastRequestError(error, REOPEN_FAILED_MESSAGE)
  if (reasonError.value !== '') return
  const isStateChange = (isUnprocessable && serverErrors?.[STATUS_FIELD]) || status === HTTP_NOT_FOUND
  if (isStateChange) emit('changed')
}

async function confirmReopen() {
  if (isReopening.value || !props.closeout) return
  reasonError.value = findReopenReasonError(reasonText.value)
  if (reasonError.value !== '') return
  isReopening.value = true
  try {
    await reopenCloseout(props.closeout.id, { [REASON_FIELD]: reasonText.value.trim() })
    toast.success(REOPEN_SUCCESS_MESSAGE)
    emit('changed')
  } catch (error) {
    applyReopenError(error)
  } finally {
    isReopening.value = false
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
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="confirmReopen">
      <p class="text-sm text-ink">{{ promptText }}</p>
      <div>
        <label :for="REASON_ID" class="mb-1 block text-sm font-semibold text-ink">{{ REASON_LABEL }}</label>
        <textarea
          :id="REASON_ID"
          v-model="reasonText"
          rows="3"
          required
          :maxlength="REASON_MAX_LENGTH"
          class="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page"
          :disabled="isReopening"
          :aria-invalid="reasonError !== ''"
          :aria-describedby="reasonError !== '' ? REASON_ERROR_ID : undefined"
        ></textarea>
        <p v-if="reasonError !== ''" :id="REASON_ERROR_ID" role="alert" class="mt-1 text-xs text-danger">
          {{ reasonError }}
        </p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isReopening" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isReopening">
        <template v-if="isReopening">Reopening…</template>
        <template v-else>Reopen day-end</template>
      </button>
    </template>
  </Modal>
</template>
