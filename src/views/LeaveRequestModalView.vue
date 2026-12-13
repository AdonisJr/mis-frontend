<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import TimekeepingEventList from '@/components/TimekeepingEventList.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  approveLeaveRequest,
  cancelLeaveRequest,
  fetchLeaveRequest,
  rejectLeaveRequest,
} from '@/services/leaveRequestService.js'
import { formatDaysByYear, getPaidChip } from '@/utils/leaveDisplay.js'
import {
  LEAVE_ACTION_APPROVE,
  LEAVE_ACTION_CANCEL,
  LEAVE_ACTION_REJECT,
  buildLeaveDecisionMessage,
  buildLeaveEventRows,
  buildLeaveRequestRows,
} from '@/utils/leaveRequestDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { canDecideRequest, formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const MODAL_TITLE = 'Review leave request'
const ACTION_CALLS = Object.freeze({
  [LEAVE_ACTION_APPROVE]: approveLeaveRequest,
  [LEAVE_ACTION_REJECT]: rejectLeaveRequest,
  [LEAVE_ACTION_CANCEL]: cancelLeaveRequest,
})
const ACTION_TITLES = Object.freeze({ approve: 'Approve leave request', reject: 'Reject leave request', cancel: 'Cancel leave request' })
const ACTION_LABELS = Object.freeze({ approve: 'Approve', reject: 'Reject', cancel: 'Cancel leave' })
const ACTION_SUCCESS_MESSAGES = Object.freeze({
  approve: 'Leave approved.',
  reject: 'Leave rejected.',
  cancel: 'Leave cancelled. The balance was restored.',
})
const CANNOT_DECIDE_HINT =
  "Only an admin or the head of the employee's department can approve or reject this leave request, never the person who entered it, and never the employee the request is about."
const LOAD_FAILED_MESSAGE = 'Could not load the leave request.'
const ACTION_FAILED_MESSAGE = 'Could not save the change.'
const LOADING_TEXT = 'Loading the leave request…'
const PENDING_STATUS = 'pending'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const TERM_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  requestId: { type: Number, default: null },
})

const emit = defineEmits(['close', 'changed'])

const detail = ref(null)
const isLoading = ref(false)
const isActing = ref(false)
const pendingAction = ref(null)
let detailRequestId = 0

const toast = useToast()

const summaryRow = computed(() => (detail.value === null ? null : buildLeaveRequestRows([detail.value])[0]))
const eventRows = computed(() => buildLeaveEventRows(detail.value))
const paidChip = computed(() => getPaidChip(detail.value?.leave_type?.is_paid))
const byYearText = computed(() => formatDaysByYear(detail.value?.days_by_year))
const canDecide = computed(() => canDecideRequest(detail.value))
const canCancel = computed(() => detail.value?.can_cancel === true)
const isPendingWithoutRight = computed(() => detail.value?.status === PENDING_STATUS && !canDecide.value)
const decidedText = computed(() => formatActorStamp(detail.value?.decided_by, detail.value?.decided_at))
const cancelledText = computed(() => formatActorStamp(detail.value?.cancelled_by, detail.value?.cancelled_at))
const isConfirmOpen = computed(() => pendingAction.value !== null)
const confirmTitle = computed(() => ACTION_TITLES[pendingAction.value] ?? '')
const confirmLabel = computed(() => ACTION_LABELS[pendingAction.value] ?? '')
const confirmMessage = computed(() => (pendingAction.value === null ? '' : buildLeaveDecisionMessage(detail.value, pendingAction.value)))
const isConfirmDestructive = computed(() => pendingAction.value !== LEAVE_ACTION_APPROVE)

function formatActorStamp(actor, stampText) {
  if (!actor) return NO_VALUE_LABEL
  return `${actor.name} · ${formatManilaTimestamp(stampText)}`
}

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
    const detailResponse = await fetchLeaveRequest(props.requestId)
    if (requestId !== detailRequestId) return
    detail.value = detailResponse?.leave_request ?? null
  } catch (error) {
    if (requestId !== detailRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === detailRequestId) isLoading.value = false
  }
}

function openRequest() {
  detail.value = null
  pendingAction.value = null
  isActing.value = false
  loadDetail()
}

function closeModal() {
  if (isActing.value) return
  emit('close')
}

function cancelAction() {
  if (isActing.value) return
  pendingAction.value = null
}

async function confirmAction() {
  if (isActing.value || pendingAction.value === null) return
  const chosenAction = pendingAction.value
  isActing.value = true
  try {
    await ACTION_CALLS[chosenAction](props.requestId)
    toast.success(ACTION_SUCCESS_MESSAGES[chosenAction])
  } catch (error) {
    toastRequestError(error, ACTION_FAILED_MESSAGE)
  } finally {
    isActing.value = false
    pendingAction.value = null
    emit('changed')
    loadDetail()
  }
}

watch(
  () => `${props.requestId}-${props.isOpen}`,
  () => {
    if (props.isOpen && props.requestId !== null) openRequest()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <p v-if="detail === null" class="text-sm text-ink-muted" role="status">{{ isLoading ? LOADING_TEXT : LOAD_FAILED_MESSAGE }}</p>
    <div v-else class="space-y-4">
      <dl class="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div>
          <dt :class="TERM_CLASS">Employee</dt>
          <dd class="font-semibold text-ink">{{ summaryRow.employee }}</dd>
          <dd class="font-mono text-xs text-ink-muted">{{ summaryRow.employeeNo }}</dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Leave type</dt>
          <dd class="text-ink">
            {{ summaryRow.type }}
            <span :class="[CHIP_CLASS, paidChip.colorClass]" class="ml-1">{{ paidChip.label }}</span>
          </dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Dates</dt>
          <dd class="tabular-nums text-ink">{{ summaryRow.dates }}</dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Days</dt>
          <dd class="tabular-nums text-ink">{{ summaryRow.days }}</dd>
          <dd v-if="byYearText" class="text-xs tabular-nums text-ink-muted">{{ byYearText }}</dd>
        </div>
        <div class="sm:col-span-2">
          <dt :class="TERM_CLASS">Reason</dt>
          <dd class="text-ink">{{ summaryRow.reason }}</dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Status</dt>
          <dd>
            <span :class="[CHIP_CLASS, summaryRow.statusChip.colorClass]">{{ summaryRow.statusChip.label }}</span>
          </dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Entered by</dt>
          <dd class="text-ink">{{ summaryRow.requested_by }}</dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Decided by</dt>
          <dd class="tabular-nums text-ink">{{ decidedText }}</dd>
        </div>
        <div>
          <dt :class="TERM_CLASS">Cancelled by</dt>
          <dd class="tabular-nums text-ink">{{ cancelledText }}</dd>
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
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isActing" @click="closeModal">
        Close
      </button>
      <button
        v-if="canCancel"
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        class="text-danger"
        :disabled="isActing || isLoading"
        @click="pendingAction = LEAVE_ACTION_CANCEL"
      >
        Cancel leave
      </button>
      <button
        v-if="canDecide"
        type="button"
        :class="SECONDARY_BUTTON_CLASS"
        class="text-danger"
        :disabled="isActing || isLoading"
        @click="pendingAction = LEAVE_ACTION_REJECT"
      >
        Reject
      </button>
      <button
        v-if="canDecide"
        type="button"
        :class="PRIMARY_BUTTON_CLASS"
        :disabled="isActing || isLoading"
        @click="pendingAction = LEAVE_ACTION_APPROVE"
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
    :is-destructive="isConfirmDestructive"
    :is-loading="isActing"
    @confirm="confirmAction"
    @cancel="cancelAction"
  />
</template>
