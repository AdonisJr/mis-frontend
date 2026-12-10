<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import PeriodBlockerList from '@/components/PeriodBlockerList.vue'
import Modal from '@/components/modal/Modal.vue'
import { closeAccountingPeriod } from '@/services/accountingPeriodService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  CLOSE_STAGE_BLOCKED,
  CLOSE_STAGE_CONFIRM,
  CLOSE_STAGE_WARNED,
  buildClosePayload,
  pickCloseStage,
  readCloseRefusal,
} from '@/utils/accountingPeriodForm.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'

const MODAL_TITLE = 'Close month'
const CLOSE_LABEL = 'Close month'
const CLOSE_ANYWAY_LABEL = 'Close anyway'
const CLOSING_LABEL = 'Closing…'
const CANCEL_LABEL = 'Cancel'
const DONE_LABEL = 'Done'
const CLOSE_FAILED_MESSAGE = 'Could not close the month.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  periodRow: { type: Object, default: null },
})

const emit = defineEmits(['close', 'changed'])

const closeStage = ref(CLOSE_STAGE_CONFIRM)
const closeRefusal = ref(null)
const isClosing = ref(false)

const toast = useToast()

const isConfirmStage = computed(() => closeStage.value === CLOSE_STAGE_CONFIRM)
const isWarnedStage = computed(() => closeStage.value === CLOSE_STAGE_WARNED)
const isBlockedStage = computed(() => closeStage.value === CLOSE_STAGE_BLOCKED)
const promptText = computed(() => {
  if (!props.periodRow) return ''
  return `Close ${props.periodRow.label}? Entries dated in it can no longer be posted, created, edited or reversed.`
})

function resetModal() {
  closeStage.value = CLOSE_STAGE_CONFIRM
  closeRefusal.value = null
  isClosing.value = false
}

function closeModal() {
  if (isClosing.value) return
  emit('close')
}

function toastRequestError(error) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? CLOSE_FAILED_MESSAGE)
}

function showRefusal(refusal) {
  closeRefusal.value = refusal
  closeStage.value = pickCloseStage(refusal)
  toast.error(refusal.message)
}

function applyCloseError(error) {
  const refusal = readCloseRefusal(error)
  if (refusal !== null) return showRefusal(refusal)
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (!routedError.shouldReload) return toastRequestError(error)
  toast.error(routedError.message || CLOSE_FAILED_MESSAGE)
  emit('changed', null)
}

async function submitClose(isWarningAcknowledged) {
  if (isClosing.value || !props.periodRow) return
  isClosing.value = true
  try {
    const closeResponse = await closeAccountingPeriod(buildClosePayload(props.periodRow, isWarningAcknowledged))
    toast.success(`${props.periodRow.label} closed.`)
    emit('changed', closeResponse.accounting_year)
  } catch (error) {
    applyCloseError(error)
  } finally {
    isClosing.value = false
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
    <div class="space-y-4">
      <p v-if="isConfirmStage" class="text-sm text-ink">{{ promptText }}</p>
      <PeriodBlockerList
        v-if="closeRefusal"
        :blockers="closeRefusal.blockers"
        :warnings="closeRefusal.warnings"
      />
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isClosing" @click="closeModal">
        {{ isBlockedStage ? DONE_LABEL : CANCEL_LABEL }}
      </button>
      <button v-if="isConfirmStage" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isClosing" @click="submitClose(false)">
        {{ isClosing ? CLOSING_LABEL : CLOSE_LABEL }}
      </button>
      <button v-if="isWarnedStage" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isClosing" @click="submitClose(true)">
        {{ isClosing ? CLOSING_LABEL : CLOSE_ANYWAY_LABEL }}
      </button>
    </template>
  </Modal>
</template>
