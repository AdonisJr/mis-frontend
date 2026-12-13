<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import TimekeepingEventList from '@/components/TimekeepingEventList.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  approveOvertimeRequest,
  fetchOvertimeRequest,
  rejectOvertimeRequest,
} from '@/services/overtimeRequestService.js'
import { approveTimeCorrection, fetchTimeCorrection, rejectTimeCorrection } from '@/services/timeCorrectionService.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import {
  DECISION_APPROVE,
  DECISION_REJECT,
  REQUEST_KIND_CORRECTION,
  REQUEST_KIND_OVERTIME,
  buildCorrectionRows,
  buildDecisionMessage,
  buildOvertimeRows,
  buildRequestEventRows,
  canDecideRequest,
  formatManilaTimestamp,
} from '@/utils/timekeepingRequestDisplay.js'

const REQUEST_CALLS = Object.freeze({
  [REQUEST_KIND_CORRECTION]: Object.freeze({
    detailKey: 'time_correction',
    title: 'Review correction',
    fetch: fetchTimeCorrection,
    approve: approveTimeCorrection,
    reject: rejectTimeCorrection,
  }),
  [REQUEST_KIND_OVERTIME]: Object.freeze({
    detailKey: 'overtime_request',
    title: 'Review overtime request',
    fetch: fetchOvertimeRequest,
    approve: approveOvertimeRequest,
    reject: rejectOvertimeRequest,
  }),
})
const DECISION_TITLES = Object.freeze({ approve: 'Approve request', reject: 'Reject request' })
const DECISION_LABELS = Object.freeze({ approve: 'Approve', reject: 'Reject' })
const DECISION_SUCCESS_MESSAGES = Object.freeze({ approve: 'Request approved.', reject: 'Request rejected.' })
const CANNOT_DECIDE_HINT =
  "Only an admin or the head of the employee's department can approve or reject this request, never the person who entered it, and never the employee the request is about."
const LOAD_FAILED_MESSAGE = 'Could not load the request.'
const DECISION_FAILED_MESSAGE = 'Could not save the decision.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const PENDING_STATUS = 'pending'
const LOADING_TEXT = 'Loading the request…'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  requestKind: { type: String, default: REQUEST_KIND_CORRECTION },
  requestId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'changed'])

const detail = ref(null)
const isLoading = ref(false)
const isDeciding = ref(false)
const pendingDecision = ref(null)
let detailRequestId = 0

const toast = useToast()

const requestCalls = computed(() => REQUEST_CALLS[props.requestKind] ?? REQUEST_CALLS[REQUEST_KIND_CORRECTION])
const isOvertime = computed(() => props.requestKind === REQUEST_KIND_OVERTIME)
const summaryRow = computed(() => {
  if (detail.value === null) return null
  const buildRows = isOvertime.value ? buildOvertimeRows : buildCorrectionRows
  return buildRows([detail.value])[0]
})
const eventRows = computed(() => buildRequestEventRows(detail.value))
const canDecide = computed(() => canDecideRequest(detail.value))
const isPendingWithoutRight = computed(() => detail.value?.status === 'pending' && !canDecide.value)
const decidedText = computed(() => {
  if (!detail.value?.decided_by) return NO_VALUE_LABEL
  return `${detail.value.decided_by.name} · ${formatManilaTimestamp(detail.value.decided_at)}`
})
const isConfirmOpen = computed(() => pendingDecision.value !== null)
const confirmTitle = computed(() => DECISION_TITLES[pendingDecision.value] ?? '')
const confirmLabel = computed(() => DECISION_LABELS[pendingDecision.value] ?? '')
const confirmMessage = computed(() => (pendingDecision.value === null ? '' : buildDecisionMessage(detail.value, pendingDecision.value)))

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
    const detailResponse = await requestCalls.value.fetch(props.requestId)
    if (requestId !== detailRequestId) return
    detail.value = detailResponse?.[requestCalls.value.detailKey] ?? null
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
    await requestCalls.value[decision](props.requestId)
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
  () => `${props.requestKind}-${props.requestId}-${props.isOpen}`,
  () => {
    if (props.isOpen && props.requestId !== null) openRequest()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="requestCalls.title" size="lg" @close="closeModal">
    <p v-if="detail === null" class="text-sm text-ink-muted" role="status">{{ isLoading ? LOADING_TEXT : LOAD_FAILED_MESSAGE }}</p>
    <div v-else class="space-y-4">
      <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Employee</dt>
          <dd class="font-semibold text-ink">{{ summaryRow.employee }}</dd>
          <dd class="font-mono text-xs text-ink-muted">{{ summaryRow.employeeNo }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Date</dt>
          <dd class="tabular-nums text-ink">{{ summaryRow.date }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ isOvertime ? 'Hours' : 'Times' }}</dt>
          <dd class="tabular-nums text-ink">{{ isOvertime ? summaryRow.hours : summaryRow.times }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Status</dt>
          <dd>
            <span :class="[CHIP_CLASS, summaryRow.statusChip.colorClass]">{{ summaryRow.statusChip.label }}</span>
          </dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Reason</dt>
          <dd class="text-ink">{{ summaryRow.reason }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Entered by</dt>
          <dd class="text-ink">{{ summaryRow.requested_by }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Decided by</dt>
          <dd class="tabular-nums text-ink">{{ decidedText }}</dd>
        </div>
      </dl>
      <p v-if="isPendingWithoutRight" class="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning" role="status">
        {{ CANNOT_DECIDE_HINT }}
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
        @click="pendingDecision = DECISION_REJECT"
      >
        Reject
      </button>
      <button
        v-if="canDecide"
        type="button"
        :class="PRIMARY_BUTTON_CLASS"
        :disabled="isDeciding || isLoading"
        @click="pendingDecision = DECISION_APPROVE"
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
    :is-destructive="pendingDecision === DECISION_REJECT"
    :is-loading="isDeciding"
    @confirm="confirmDecision"
    @cancel="cancelDecision"
  />
</template>
