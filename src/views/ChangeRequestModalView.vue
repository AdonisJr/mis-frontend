<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ChangeRequestValueList from '@/components/ChangeRequestValueList.vue'
import TimekeepingEventList from '@/components/TimekeepingEventList.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  approveChangeRequest,
  fetchChangeRequest,
  rejectChangeRequest,
} from '@/services/employeeChangeRequestService.js'
import {
  CHANGE_DECISION_APPROVE,
  CHANGE_DECISION_REJECT,
  buildChangeDecisionMessage,
  buildChangeRequestEventRows,
  buildChangeRequestRows,
  buildChangeValueRows,
} from '@/utils/changeRequestDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const MODAL_TITLE = 'Review change request'
const DECISION_TITLES = Object.freeze({ approve: 'Approve change request', reject: 'Reject change request' })
const DECISION_LABELS = Object.freeze({ approve: 'Approve', reject: 'Reject' })
const DECISION_CALLS = Object.freeze({ approve: approveChangeRequest, reject: rejectChangeRequest })
const DECISION_SUCCESS_MESSAGES = Object.freeze({
  approve: 'Change request approved. The employee record is updated.',
  reject: 'Change request rejected.',
})
const OWN_REQUEST_HINT = 'You cannot approve or reject your own change request.'
const LOAD_FAILED_MESSAGE = 'Could not load the change request.'
const DECISION_FAILED_MESSAGE = 'Could not save the decision.'
const PENDING_STATUS = 'pending'
const LOADING_TEXT = 'Loading the change request…'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  changeRequestId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'changed'])

const detail = ref(null)
const isLoading = ref(false)
const isDeciding = ref(false)
const pendingDecision = ref(null)
let detailRequestId = 0

const toast = useToast()

const summaryRow = computed(() => (detail.value === null ? null : buildChangeRequestRows([detail.value])[0]))
const valueRows = computed(() => buildChangeValueRows(detail.value))
const eventRows = computed(() => buildChangeRequestEventRows(detail.value))
const canDecide = computed(() => detail.value?.status === PENDING_STATUS && detail.value?.can_decide === true)
const isPendingWithoutRight = computed(() => detail.value?.status === PENDING_STATUS && !canDecide.value)
const decidedText = computed(() => {
  if (!detail.value?.decided_by) return NO_VALUE_LABEL
  return `${detail.value.decided_by.name} · ${formatManilaTimestamp(detail.value.decided_at)}`
})
const isConfirmOpen = computed(() => pendingDecision.value !== null)
const confirmTitle = computed(() => DECISION_TITLES[pendingDecision.value] ?? '')
const confirmLabel = computed(() => DECISION_LABELS[pendingDecision.value] ?? '')
const confirmMessage = computed(() =>
  pendingDecision.value === null ? '' : buildChangeDecisionMessage(detail.value, pendingDecision.value),
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDetail() {
  const requestId = ++detailRequestId
  isLoading.value = true
  try {
    const detailResponse = await fetchChangeRequest(props.changeRequestId)
    if (requestId !== detailRequestId) return
    detail.value = detailResponse?.change_request ?? null
  } catch (error) {
    if (requestId !== detailRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === detailRequestId) isLoading.value = false
  }
}

function openRequest() {
  detail.value = null
  pendingDecision.value = null
  isDeciding.value = false
  loadDetail()
}

function closeModal() {
  if (isDeciding.value) return
  emit('close')
}

function cancelDecision() {
  if (isDeciding.value) return
  pendingDecision.value = null
}

async function confirmDecision() {
  if (isDeciding.value || pendingDecision.value === null) return
  const decision = pendingDecision.value
  isDeciding.value = true
  try {
    await DECISION_CALLS[decision](props.changeRequestId)
    toast.success(DECISION_SUCCESS_MESSAGES[decision])
  } catch (error) {
    toastRequestError(error, DECISION_FAILED_MESSAGE)
  } finally {
    isDeciding.value = false
    pendingDecision.value = null
    emit('changed')
    loadDetail()
  }
}

watch(
  () => `${props.changeRequestId}-${props.isOpen}`,
  () => {
    if (props.isOpen && props.changeRequestId !== null) openRequest()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <p v-if="detail === null" class="text-sm text-ink-muted" role="status">{{ isLoading ? LOADING_TEXT : LOAD_FAILED_MESSAGE }}</p>
    <div v-else class="space-y-4">
      <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Employee</dt>
          <dd class="font-semibold text-ink">{{ summaryRow.employee }}</dd>
          <dd class="font-mono text-xs text-ink-muted">{{ summaryRow.employeeNo }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Status</dt>
          <dd>
            <span :class="[CHIP_CLASS, summaryRow.statusChip.colorClass]">{{ summaryRow.statusChip.label }}</span>
          </dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Reason</dt>
          <dd class="text-ink">{{ detail.reason ?? NO_VALUE_LABEL }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Filed by</dt>
          <dd class="text-ink">{{ detail.requested_by?.name ?? NO_VALUE_LABEL }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Decided by</dt>
          <dd class="tabular-nums text-ink">{{ decidedText }}</dd>
        </div>
      </dl>
      <ChangeRequestValueList :rows="valueRows" />
      <p v-if="isPendingWithoutRight" class="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning" role="status">
        {{ OWN_REQUEST_HINT }}
      </p>
      <div>
        <h3 class="mb-1 text-sm font-bold text-ink">History</h3>
        <TimekeepingEventList :rows="eventRows" />
      </div>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isDeciding" @click="closeModal">
        Close
      </button>
      <button
        v-if="canDecide"
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        class="text-danger"
        :disabled="isDeciding || isLoading"
        @click="pendingDecision = CHANGE_DECISION_REJECT"
      >
        Reject
      </button>
      <button
        v-if="canDecide"
        type="button"
        :class="PRIMARY_BUTTON_CLASS"
        :disabled="isDeciding || isLoading"
        @click="pendingDecision = CHANGE_DECISION_APPROVE"
      >
        Approve
      </button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="isConfirmOpen"
    :title="confirmTitle"
    :message="confirmMessage"
    :confirm-label="confirmLabel"
    :is-destructive="pendingDecision === CHANGE_DECISION_REJECT"
    :is-loading="isDeciding"
    @confirm="confirmDecision"
    @cancel="cancelDecision"
  />
</template>
