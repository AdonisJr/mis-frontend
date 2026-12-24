<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import TabList from '@/components/TabList.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  APPROVAL_KIND_LEAVE,
  approveApprovalRequest,
  fetchApprovalRequests,
  rejectApprovalRequest,
} from '@/services/departmentApprovalService.js'
import {
  APPROVAL_COLUMNS,
  APPROVAL_TABS,
  buildApprovalDecisionMessage,
  buildApprovalRows,
} from '@/utils/approvalDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'
import { DECISION_APPROVE, DECISION_REJECT } from '@/utils/timekeepingRequestDisplay.js'

const TAB_ID_PREFIX = 'approvals'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No pending requests from your department.'
const LOAD_FAILED_MESSAGE = 'Could not load the requests.'
const DECISION_FAILED_MESSAGE = 'Could not save the decision.'
const DECISION_TITLES = Object.freeze({ approve: 'Approve request', reject: 'Reject request' })
const DECISION_LABELS = Object.freeze({ approve: 'Approve', reject: 'Reject' })
const DECISION_SUCCESS_MESSAGES = Object.freeze({ approve: 'Request approved.', reject: 'Request rejected.' })
const DECISION_CALLS = Object.freeze({ approve: approveApprovalRequest, reject: rejectApprovalRequest })
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const activeKind = ref(APPROVAL_KIND_LEAVE)
const listResponse = ref(null)
const page = ref(FIRST_PAGE)
const pageMeta = ref(createEmptyPageMeta())
const isLoading = ref(false)
const isDeciding = ref(false)
const pendingDecision = ref(null)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildApprovalRows(activeKind.value, listResponse.value))
const isConfirmOpen = computed(() => pendingDecision.value !== null)
const confirmTitle = computed(() => DECISION_TITLES[pendingDecision.value?.decision] ?? '')
const confirmLabel = computed(() => DECISION_LABELS[pendingDecision.value?.decision] ?? '')
const confirmMessage = computed(() => {
  if (pendingDecision.value === null) return ''
  return buildApprovalDecisionMessage(pendingDecision.value.row, pendingDecision.value.decision)
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getPanelProps(tabKey) {
  return {
    id: `${TAB_ID_PREFIX}-panel-${tabKey}`,
    role: 'tabpanel',
    'aria-labelledby': `${TAB_ID_PREFIX}-tab-${tabKey}`,
  }
}

async function loadRequests() {
  const requestId = ++listRequestId
  const requestKind = activeKind.value
  isLoading.value = true
  try {
    const approvalResponse = await fetchApprovalRequests(requestKind, { page: page.value })
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(approvalResponse?.meta)) {
      page.value = approvalResponse.meta.last_page
      loadRequests()
      return
    }
    listResponse.value = approvalResponse
    pageMeta.value = approvalResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    listResponse.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeKind(nextKind) {
  activeKind.value = nextKind
  page.value = FIRST_PAGE
  listResponse.value = null
  loadRequests()
}

function changePage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  page.value = nextPage
  loadRequests()
}

function askDecision(row, decision) {
  pendingDecision.value = { row, decision }
}

function cancelDecision() {
  if (isDeciding.value) return
  pendingDecision.value = null
}

async function confirmDecision() {
  if (isDeciding.value || pendingDecision.value === null) return
  const { row, decision } = pendingDecision.value
  isDeciding.value = true
  try {
    await DECISION_CALLS[decision](activeKind.value, row.request.id)
    toast.success(DECISION_SUCCESS_MESSAGES[decision])
  } catch (error) {
    toastRequestError(error, DECISION_FAILED_MESSAGE)
  } finally {
    isDeciding.value = false
    pendingDecision.value = null
    loadRequests()
  }
}

onMounted(loadRequests)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <TabList :model-value="activeKind" :tabs="APPROVAL_TABS" :id-prefix="TAB_ID_PREFIX" @update:model-value="changeKind" />
    <div v-bind="getPanelProps(activeKind)">
      <DataTable :columns="APPROVAL_COLUMNS[activeKind]" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
        <template #cell-employee="{ row }">
          <span class="block font-semibold">{{ row.employee }}</span>
          <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
        </template>
        <template #cell-dates="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-days="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-date="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-times="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-hours="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-reason="{ value }"><span class="block max-w-64 truncate" :title="value">{{ value }}</span></template>
        <template #cell-status="{ row }">
          <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
        </template>
        <template #actions="{ row }">
          <div v-if="row.canDecide" class="flex justify-end gap-2">
            <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" :disabled="isDeciding" @click="askDecision(row, DECISION_REJECT)">
              Reject
            </button>
            <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isDeciding" @click="askDecision(row, DECISION_APPROVE)">
              Approve
            </button>
          </div>
        </template>
      </DataTable>
      <TablePagination
        v-if="pageMeta.total > 0"
        :current-page="pageMeta.current_page"
        :last-page="pageMeta.last_page"
        :per-page="pageMeta.per_page"
        :total="pageMeta.total"
        :is-disabled="isLoading"
        @change-page="changePage"
      />
    </div>
  </section>

  <ConfirmDialog
    :is-open="isConfirmOpen"
    :title="confirmTitle"
    :message="confirmMessage"
    :confirm-label="confirmLabel"
    :is-destructive="pendingDecision?.decision === DECISION_REJECT"
    :is-loading="isDeciding"
    @confirm="confirmDecision"
    @cancel="cancelDecision"
  />
</template>
