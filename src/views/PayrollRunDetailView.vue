<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import PayrollAdjustmentTable from '@/components/PayrollAdjustmentTable.vue'
import PayrollExclusionTable from '@/components/PayrollExclusionTable.vue'
import PayrollLineTable from '@/components/PayrollLineTable.vue'
import PayrollRunTotals from '@/components/PayrollRunTotals.vue'
import SkeletonActionRow from '@/components/SkeletonActionRow.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { JOURNAL_ENTRY_DETAIL_ROUTE_NAME, PAYROLL_REGISTER_ROUTE_NAME, PAYROLL_RUNS_ROUTE_NAME } from '@/routeNames.js'
import { PAYROLL_APPROVER_ROLES, ROUTE_ROLES } from '@/routeRoles.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  approvePayrollRun,
  computePayrollRun,
  computePayrollRunEmployee,
  deletePayrollAdjustment,
  deletePayrollExclusion,
  fetchPayrollRun,
} from '@/services/payrollRunService.js'
import { useAuthStore } from '@/stores/authStore.js'
import PayrollAdjustmentFormModalView from '@/views/PayrollAdjustmentFormModalView.vue'
import PayrollPaymentModalView from '@/views/PayrollPaymentModalView.vue'
import PayrollReasonModalView from '@/views/PayrollReasonModalView.vue'
import PayrollRunLineModalView from '@/views/PayrollRunLineModalView.vue'
import PayrollRunPaymentsPanelView from '@/views/PayrollRunPaymentsPanelView.vue'
import PayrollRunPayslipsPanelView from '@/views/PayrollRunPayslipsPanelView.vue'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { buildEmployeeOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import {
  buildAdjustmentRows,
  buildBlockingNotice,
  buildExclusionRows,
  buildMissingEmployeeRows,
  buildPayrollLineRows,
} from '@/utils/payrollLineDisplay.js'
import {
  RUN_STATUS_COMPUTED,
  RUN_STATUS_DRAFT,
  buildApproveRunMessage,
  buildAsOfNote,
  buildPostingNotice,
  buildRunAuditItems,
  buildRunInfoItems,
  formatRunNumber,
  getRunStatusChip,
  getRunTypeLabel,
  readRunActions,
} from '@/utils/payrollRunDisplay.js'
import { buildRunTotalItems } from '@/utils/payrollTotals.js'
import { toRecordId } from '@/utils/sectionForm.js'

const HTTP_NOT_FOUND = 404
const NO_DIALOG = ''
const DIALOG_APPROVE = 'approve'
const DIALOG_REMOVE_ADJUSTMENT = 'remove-adjustment'
const DIALOG_INCLUDE_AGAIN = 'include-again'
const MODAL_ADJUSTMENT = 'adjustment'
const MODAL_CANCEL = 'cancel'
const MODAL_EXCLUDE = 'exclude'
const MODAL_PAYMENT = 'payment'
const NO_MODAL = ''
const NOT_FOUND_TEXT = 'This payroll run does not exist.'
const BACK_LABEL = 'Back to payroll runs'
const DRAFT_EMPTY_TEXT = 'Compute the run to see its employees.'
const LINES_EMPTY_TEXT = 'No employees in this run.'
const PREPARER_NOTICE =
  'Another admin must approve this run. The person who created it, or who entered an adjustment or exclusion, cannot approve it.'
const DIALOG_TEXT = Object.freeze({
  approve: { title: 'Approve payroll run', confirmLabel: 'Approve' },
  'remove-adjustment': {
    title: 'Remove adjustment',
    confirmLabel: 'Remove',
    message: 'Remove this adjustment? The figures change at once.',
  },
  'include-again': {
    title: 'Include employee again',
    confirmLabel: 'Include again',
    message: 'Include this employee in the run again? The figures change at once.',
  },
})
const LOAD_FAILED_MESSAGE = 'Could not load the payroll run.'
const COMPUTE_FAILED_MESSAGE = 'Could not compute the payroll run.'
const RECOMPUTE_FAILED_MESSAGE = 'Could not recompute the employee.'
const APPROVE_FAILED_MESSAGE = 'Could not approve the payroll run.'
const REMOVE_FAILED_MESSAGE = 'Could not remove the adjustment.'
const INCLUDE_FAILED_MESSAGE = 'Could not include the employee again.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const NOTICE_CLASS = 'border-t border-line bg-warning-soft px-4 py-2 text-sm text-warning'
const PANEL_CLASS = 'rounded-lg border border-line bg-surface'
const PANEL_HEADER_CLASS = 'flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const toast = useToast()
const authStore = useAuthStore()

const run = ref(null)
const isLoading = ref(false)
const isNotFound = ref(false)
const isActing = ref(false)
const isComputing = ref(false)
const openDialog = ref(NO_DIALOG)
const openModal = ref(NO_MODAL)
const pendingRecordId = ref(null)
const modalEmployeeId = ref('')
const editingAdjustment = ref(null)
const lineId = ref(null)
const payingLineRow = ref(null)
let runRequestId = 0

const runId = computed(() => toRecordId(route.params.runId))
const actions = computed(() => readRunActions(run.value))
const canApproveHere = computed(() => actions.value.canApprove && authStore.hasAnyRole(PAYROLL_APPROVER_ROLES))
const isPreparerNoticeShown = computed(
  () => run.value?.status === RUN_STATUS_COMPUTED && run.value.is_preparer === true && authStore.hasAnyRole(PAYROLL_APPROVER_ROLES),
)
const statusChip = computed(() => getRunStatusChip(run.value?.status))
const typeText = computed(() => getRunTypeLabel(run.value?.type))
const numberText = computed(() => formatRunNumber(run.value))
const computeLabel = computed(() => (run.value?.status === RUN_STATUS_DRAFT ? 'Compute' : 'Recompute'))
const infoItems = computed(() => buildRunInfoItems(run.value))
const auditItems = computed(() => buildRunAuditItems(run.value))
const totalItems = computed(() => buildRunTotalItems(run.value))
const asOfNote = computed(() => buildAsOfNote(run.value))
const blockingNotice = computed(() => buildBlockingNotice(run.value))
const postingNotice = computed(() => buildPostingNotice(run.value))
const canOpenJournal = computed(
  () => run.value?.journal_entry_id != null && authStore.hasAnyRole(ROUTE_ROLES[JOURNAL_ENTRY_DETAIL_ROUTE_NAME]),
)
const isPaymentsPanelShown = computed(() => (run.value?.payments?.length ?? 0) > 0 || actions.value.canDownloadBankFile)
const lineRows = computed(() => buildPayrollLineRows(run.value?.lines))
const missingRows = computed(() => buildMissingEmployeeRows(run.value))
const adjustmentRows = computed(() => buildAdjustmentRows(run.value?.adjustments))
const exclusionRows = computed(() => buildExclusionRows(run.value?.exclusions))
const linesEmptyText = computed(() => (run.value?.status === RUN_STATUS_DRAFT ? DRAFT_EMPTY_TEXT : LINES_EMPTY_TEXT))
const employeeOptions = computed(() =>
  (run.value?.employees ?? []).map((employee) => ({ value: String(employee.id), label: buildEmployeeOptionLabel(employee) })),
)
const dialogText = computed(() => DIALOG_TEXT[openDialog.value] ?? {})
const dialogMessage = computed(() => (openDialog.value === DIALOG_APPROVE ? buildApproveRunMessage(run.value) : (dialogText.value.message ?? '')))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRun() {
  const requestId = ++runRequestId
  isNotFound.value = false
  if (runId.value === null) {
    run.value = null
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    const runResponse = await fetchPayrollRun(runId.value)
    if (requestId !== runRequestId) return
    run.value = runResponse?.payroll_run ?? null
  } catch (error) {
    if (requestId !== runRequestId) return
    run.value = null
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === runRequestId) isLoading.value = false
  }
}

function applyActionError(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (routedError.shouldReload) toast.error(routedError.message || fallbackMessage)
  else toastRequestError(error, fallbackMessage)
  const status = error.response?.status
  if (routedError.shouldReload || status === HTTP_NOT_FOUND || status === HTTP_FORBIDDEN) loadRun()
}

// the run id is kept from the start, so a slow answer never lands on another run
async function runAction(performAction, fallbackMessage) {
  if (isActing.value || run.value === null) return
  const startedRunId = run.value.id
  isActing.value = true
  try {
    const actionResponse = await performAction(startedRunId)
    if (startedRunId !== runId.value) return
    await loadRun()
    return { actionResponse }
  } catch (error) {
    if (startedRunId === runId.value) applyActionError(error, fallbackMessage)
  } finally {
    isActing.value = false
    openDialog.value = NO_DIALOG
  }
}

async function computeRun() {
  isComputing.value = true
  const computeResponse = await runAction(computePayrollRun, COMPUTE_FAILED_MESSAGE)
  isComputing.value = false
  if (computeResponse) toast.success('Run computed.')
}

async function recomputeEmployee(lineRow) {
  const recomputeResponse = await runAction((startedRunId) => computePayrollRunEmployee(startedRunId, lineRow.employeeId), RECOMPUTE_FAILED_MESSAGE)
  if (recomputeResponse) toast.success('Employee recomputed.')
}

async function confirmApprove() {
  const approveResponse = await runAction(approvePayrollRun, APPROVE_FAILED_MESSAGE)
  if (approveResponse) toast.success(`Approved as ${approveResponse.actionResponse?.payroll_run?.run_number}.`)
}

async function confirmRemoveAdjustment() {
  const removeResponse = await runAction(() => deletePayrollAdjustment(pendingRecordId.value), REMOVE_FAILED_MESSAGE)
  if (removeResponse) toast.success('Adjustment removed.')
}

async function confirmIncludeAgain() {
  const includeResponse = await runAction(() => deletePayrollExclusion(pendingRecordId.value), INCLUDE_FAILED_MESSAGE)
  if (includeResponse) toast.success('Employee included again.')
}

function confirmDialog() {
  if (openDialog.value === DIALOG_APPROVE) confirmApprove()
  else if (openDialog.value === DIALOG_REMOVE_ADJUSTMENT) confirmRemoveAdjustment()
  else confirmIncludeAgain()
}

function closeDialog() {
  if (isActing.value) return
  openDialog.value = NO_DIALOG
}

function askRemoveAdjustment(adjustmentId) {
  pendingRecordId.value = adjustmentId
  openDialog.value = DIALOG_REMOVE_ADJUSTMENT
}

function askIncludeAgain(exclusionId) {
  pendingRecordId.value = exclusionId
  openDialog.value = DIALOG_INCLUDE_AGAIN
}

function openAdjustmentModal(employeeIdText, adjustment) {
  modalEmployeeId.value = employeeIdText
  editingAdjustment.value = adjustment
  openModal.value = MODAL_ADJUSTMENT
}

function editAdjustment(adjustmentId) {
  openAdjustmentModal('', run.value.adjustments.find((adjustment) => adjustment.id === adjustmentId) ?? null)
}

function openExcludeModal(employeeIdText) {
  modalEmployeeId.value = employeeIdText
  openModal.value = MODAL_EXCLUDE
}

function openPaymentModal(lineRow) {
  payingLineRow.value = lineRow
  openModal.value = MODAL_PAYMENT
}

function closeModal() {
  openModal.value = NO_MODAL
  lineId.value = null
  payingLineRow.value = null
}

function reloadAfterModal() {
  closeModal()
  loadRun()
}

watch(
  runId,
  () => {
    run.value = null
    closeModal()
    openDialog.value = NO_DIALOG
    loadRun()
  },
  { immediate: true },
)
</script>

<template>
  <SkeletonRegion v-if="isLoading && !run" class="space-y-4">
    <SkeletonActionRow :action-count="0" />
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="6" grid-class="grid gap-3 px-4 py-3 text-sm sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: PAYROLL_RUNS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">{{ BACK_LABEL }}</RouterLink>
  </section>

  <div v-if="run" class="space-y-4">
    <RouterLink :to="{ name: PAYROLL_RUNS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

    <section :class="PANEL_CLASS">
      <div :class="PANEL_HEADER_CLASS">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="font-mono text-sm font-bold text-ink">{{ numberText }}</h2>
          <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          <span class="text-xs text-ink-muted">{{ typeText }}</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <button v-if="actions.canRecompute" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isActing" @click="computeRun">
            {{ isComputing ? 'Computing…' : computeLabel }}
          </button>
          <button v-if="canApproveHere" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isActing" @click="openDialog = DIALOG_APPROVE">
            Approve
          </button>
          <button v-if="actions.canRecordPayment" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isActing" @click="openPaymentModal(null)">
            Record payment
          </button>
          <RouterLink
            v-if="canOpenJournal"
            :to="{ name: JOURNAL_ENTRY_DETAIL_ROUTE_NAME, params: { entryId: String(run.journal_entry_id) } }"
            :class="SECONDARY_BUTTON_CLASS"
          >
            Open journal entry
          </RouterLink>
          <RouterLink
            v-if="run.computed_at"
            :to="{ name: PAYROLL_REGISTER_ROUTE_NAME, params: { runId: String(run.id) } }"
            :class="SECONDARY_BUTTON_CLASS"
          >
            Register
          </RouterLink>
          <button v-if="actions.canCancel" type="button" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isActing" @click="openModal = MODAL_CANCEL">
            Cancel run
          </button>
        </div>
      </div>

      <dl class="grid gap-3 px-4 py-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="infoItem in infoItems" :key="infoItem.key">
          <dt class="text-xs text-ink-muted">{{ infoItem.label }}</dt>
          <dd class="text-ink">{{ infoItem.text }}</dd>
        </div>
      </dl>
      <p v-if="asOfNote" :class="NOTICE_CLASS">{{ asOfNote }}</p>
      <p v-if="postingNotice" :class="NOTICE_CLASS">{{ postingNotice }}</p>
      <p v-if="blockingNotice" role="alert" class="border-t border-line bg-danger-soft px-4 py-2 text-sm text-danger">{{ blockingNotice }}</p>
      <p v-if="isPreparerNoticeShown" :class="NOTICE_CLASS">{{ PREPARER_NOTICE }}</p>
      <div v-if="totalItems.length > 0" class="border-t border-line px-4 py-3"><PayrollRunTotals :items="totalItems" /></div>
      <dl v-if="auditItems.length > 0" class="grid gap-3 border-t border-line px-4 py-3 text-sm sm:grid-cols-2">
        <div v-for="auditItem in auditItems" :key="auditItem.key">
          <dt class="text-xs text-ink-muted">{{ auditItem.label }}</dt>
          <dd class="text-ink">{{ auditItem.text }}</dd>
        </div>
      </dl>
    </section>

    <section :class="PANEL_CLASS">
      <div :class="PANEL_HEADER_CLASS"><h2 class="text-sm font-bold text-ink">Employees</h2></div>
      <PayrollLineTable
        :rows="lineRows"
        :can-edit="actions.canEdit"
        :can-recompute="actions.canRecompute"
        :can-record-payment="actions.canRecordPayment"
        :is-disabled="isActing"
        :empty-text="linesEmptyText"
        @view="lineId = $event.id"
        @recompute="recomputeEmployee"
        @pay="openPaymentModal"
        @adjust="openAdjustmentModal(String($event.employeeId), null)"
        @exclude="openExcludeModal(String($event.employeeId))"
      />
    </section>

    <PayrollRunPaymentsPanelView v-if="isPaymentsPanelShown" :run="run" :is-disabled="isActing" @stale="loadRun" />
    <PayrollRunPayslipsPanelView v-if="actions.hasPayslips" :run="run" :is-disabled="isActing" @stale="loadRun" />

    <section v-if="missingRows.length > 0" :class="PANEL_CLASS">
      <div :class="PANEL_HEADER_CLASS"><h2 class="text-sm font-bold text-ink">Not in this run</h2></div>
      <ul class="divide-y divide-line text-sm">
        <li v-for="missingRow in missingRows" :key="missingRow.key" class="flex justify-between gap-3 px-4 py-2">
          <span class="text-ink">{{ missingRow.employeeName }} <span class="font-mono text-xs text-ink-muted">{{ missingRow.employeeNo }}</span></span>
          <span class="tabular-nums text-ink-muted">Previous net {{ missingRow.previousText }}</span>
        </li>
      </ul>
    </section>

    <section :class="PANEL_CLASS">
      <div :class="PANEL_HEADER_CLASS">
        <h2 class="text-sm font-bold text-ink">Adjustments</h2>
        <button v-if="actions.canEdit" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isActing" @click="openAdjustmentModal('', null)">
          Add adjustment
        </button>
      </div>
      <PayrollAdjustmentTable :rows="adjustmentRows" :can-edit="actions.canEdit" :is-disabled="isActing" @edit="editAdjustment" @remove="askRemoveAdjustment" />
    </section>

    <section :class="PANEL_CLASS">
      <div :class="PANEL_HEADER_CLASS">
        <h2 class="text-sm font-bold text-ink">Excluded employees</h2>
        <button v-if="actions.canEdit" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isActing" @click="openExcludeModal('')">
          Exclude employee
        </button>
      </div>
      <PayrollExclusionTable :rows="exclusionRows" :can-edit="actions.canEdit" :is-disabled="isActing" @remove="askIncludeAgain" />
    </section>
  </div>

  <ConfirmDialog
    :is-open="openDialog !== NO_DIALOG"
    :title="dialogText.title ?? ''"
    :message="dialogMessage"
    :confirm-label="dialogText.confirmLabel"
    :is-destructive="openDialog === DIALOG_REMOVE_ADJUSTMENT"
    :is-loading="isActing"
    @confirm="confirmDialog"
    @cancel="closeDialog"
  />
  <PayrollRunLineModalView :is-open="lineId !== null" :line-id="lineId" @close="closeModal" @stale="reloadAfterModal" />
  <PayrollAdjustmentFormModalView
    :is-open="openModal === MODAL_ADJUSTMENT"
    :run-id="run?.id ?? null"
    :adjustment="editingAdjustment"
    :employee-id="modalEmployeeId"
    :employee-options="employeeOptions"
    @close="closeModal"
    @saved="reloadAfterModal"
    @stale="reloadAfterModal"
  />
  <PayrollPaymentModalView
    :is-open="openModal === MODAL_PAYMENT"
    :run="run"
    :line-row="payingLineRow"
    @close="closeModal"
    @saved="reloadAfterModal"
    @stale="reloadAfterModal"
  />
  <PayrollReasonModalView
    :is-open="openModal === MODAL_CANCEL || openModal === MODAL_EXCLUDE"
    :mode="openModal"
    :run-id="run?.id ?? null"
    :employee-id="modalEmployeeId"
    :employee-options="employeeOptions"
    @close="closeModal"
    @saved="reloadAfterModal"
    @stale="reloadAfterModal"
  />
</template>
