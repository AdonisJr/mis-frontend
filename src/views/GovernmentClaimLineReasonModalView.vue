<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { disallowClaimLine, undoClaimLineDisallowance } from '@/services/governmentClaimService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { LINE_REASON_MAX_LENGTH, findLineReasonError } from '@/utils/governmentClaimForm.js'

const FORM_ID = 'government-line-reason-form'
const REASON_ID = 'government-line-reason'
const REASON_ERROR_ID = 'government-line-reason-error'
const MODE_DISALLOW = 'disallow'
const MODE_UNDO = 'undo'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404
const REASON_FIELD = 'reason'
const LINE_FIELD = 'line'
const REASON_LABEL = 'Reason'
const MODE_COPY = Object.freeze({
  [MODE_DISALLOW]: Object.freeze({
    title: 'Disallow line',
    submitLabel: 'Disallow line',
    busyLabel: 'Disallowing…',
    success: 'Line disallowed.',
    failure: 'Could not disallow the line.',
  }),
  [MODE_UNDO]: Object.freeze({
    title: 'Undo disallowance',
    submitLabel: 'Undo disallowance',
    busyLabel: 'Undoing…',
    success: 'Disallowance undone.',
    failure: 'Could not undo the disallowance.',
  }),
})
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  lineRow: { type: Object, default: null },
  mode: { type: String, default: MODE_DISALLOW, validator: (modeName) => [MODE_DISALLOW, MODE_UNDO].includes(modeName) },
})

const emit = defineEmits(['close', 'changed'])

const reasonText = ref('')
const reasonError = ref('')
const isSaving = ref(false)

const toast = useToast()

const copy = computed(() => MODE_COPY[props.mode])
const isDisallowMode = computed(() => props.mode === MODE_DISALLOW)
const promptText = computed(() => {
  const studentName = props.lineRow?.studentName
  if (!isDisallowMode.value) return `Restore ${studentName}'s line to open? The disallowance entry is reversed.`
  return `Disallow ${studentName}'s ${props.lineRow?.claimedText}? It posts to Government Subsidy Disallowance.`
})

function resetModal() {
  reasonText.value = ''
  reasonError.value = ''
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applySaveError(error) {
  const status = error.response?.status
  const serverErrors = error.response?.data?.errors
  const isUnprocessable = status === HTTP_UNPROCESSABLE_ENTITY
  if (isUnprocessable && serverErrors?.[REASON_FIELD]) reasonError.value = serverErrors[REASON_FIELD][0]
  if (isUnprocessable && serverErrors?.[LINE_FIELD]) toast.error(serverErrors[LINE_FIELD][0])
  else toastRequestError(error, copy.value.failure)
  if (reasonError.value !== '') return
  const isStateChange = isUnprocessable || status === HTTP_NOT_FOUND || status === HTTP_FORBIDDEN
  if (isStateChange) emit('changed', null)
}

function sendReason() {
  const reasonPayload = { [REASON_FIELD]: reasonText.value.trim() }
  if (isDisallowMode.value) return disallowClaimLine(props.lineRow.lineId, reasonPayload)
  return undoClaimLineDisallowance(props.lineRow.lineId, reasonPayload)
}

async function saveReason() {
  if (isSaving.value || !props.lineRow) return
  reasonError.value = findLineReasonError(reasonText.value)
  if (reasonError.value !== '') return
  isSaving.value = true
  try {
    const reasonResponse = await sendReason()
    toast.success(copy.value.success)
    emit('changed', reasonResponse.government_claim)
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
  <Modal :is-open="isOpen" :title="copy.title" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveReason">
      <p class="text-sm text-ink">{{ promptText }}</p>
      <div>
        <label :for="REASON_ID" class="mb-1 block text-sm font-semibold text-ink">{{ REASON_LABEL }}</label>
        <textarea
          :id="REASON_ID"
          v-model="reasonText"
          rows="3"
          required
          :maxlength="LINE_REASON_MAX_LENGTH"
          class="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page"
          :disabled="isSaving"
          :aria-invalid="reasonError !== ''"
          :aria-describedby="reasonError !== '' ? REASON_ERROR_ID : undefined"
        ></textarea>
        <p v-if="reasonError !== ''" :id="REASON_ERROR_ID" role="alert" class="mt-1 text-xs text-danger">
          {{ reasonError }}
        </p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button
        type="submit"
        :form="FORM_ID"
        :class="isDisallowMode ? DESTRUCTIVE_BUTTON_CLASS : PRIMARY_BUTTON_CLASS"
        :disabled="isSaving"
      >
        <template v-if="isSaving">{{ copy.busyLabel }}</template>
        <template v-else>{{ copy.submitLabel }}</template>
      </button>
    </template>
  </Modal>
</template>
