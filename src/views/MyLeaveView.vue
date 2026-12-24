<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import LeaveRequestFormModalView from '@/views/LeaveRequestFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  cancelMyLeaveRequest,
  fetchMyLeaveBalances,
  fetchMyLeaveRequests,
  fetchMyLeaveTypes,
  fetchMyProfile,
} from '@/services/meService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { buildEmployeeBalanceRows } from '@/utils/leaveBalanceDisplay.js'
import { LEAVE_ACTION_CANCEL, buildLeaveDecisionMessage } from '@/utils/leaveRequestDisplay.js'
import { listGenerateYearOptions } from '@/utils/payPeriodDisplay.js'
import {
  NO_RECORD_TEXT,
  OWN_LEAVE_BALANCE_COLUMNS,
  OWN_LEAVE_REQUEST_COLUMNS,
  buildOwnLeaveRequestRows,
  buildOwnLeaveTypeOptions,
} from '@/utils/selfServiceDisplay.js'
import { buildSelfEmployeeOptions } from '@/utils/selfServiceForm.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'

const BALANCES_TITLE = 'Balances'
const REQUESTS_TITLE = 'My leave requests'
const FILE_LEAVE_LABEL = 'File leave'
const CANCEL_LABEL = 'Cancel'
const YEAR_LABEL = 'Year'
const YEAR_SELECT_ID = 'my-leave-year'
const ROW_KEY = 'key'
const YEAR_TEXT_LENGTH = 4
const NUMBER_COLUMN_KEYS = Object.freeze(OWN_LEAVE_BALANCE_COLUMNS.slice(1).map((column) => column.key))
const AVAILABLE_KEY = 'available'
const EMPTY_BALANCES_TEXT = 'No leave balances for this year.'
const EMPTY_REQUESTS_TEXT = 'No leave requests yet.'
const CANCEL_DIALOG_TITLE = 'Cancel leave request'
const CANCEL_DIALOG_LABEL = 'Cancel request'
const CANCEL_SUCCESS_MESSAGE = 'Leave request cancelled.'
const LOAD_FAILED_MESSAGE = 'Could not load your leave.'
const CANCEL_FAILED_MESSAGE = 'Could not cancel the leave request.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const todayIso = getManilaTodayIso(new Date())
const currentYear = Number(todayIso.slice(0, YEAR_TEXT_LENGTH))
const yearOptions = listGenerateYearOptions(currentYear)

const profile = ref(null)
const failureText = ref('')
const year = ref(String(currentYear))
const balanceResponse = ref(null)
const leaveRequests = ref([])
const leaveTypes = ref([])
const requestPage = ref(FIRST_PAGE)
const pageMeta = ref(createEmptyPageMeta())
const isBalancesLoading = ref(false)
const isRequestsLoading = ref(false)
const isFormOpen = ref(false)
const isCancelling = ref(false)
const cancelTarget = ref(null)
let balancesRequestId = 0
let requestsRequestId = 0

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

const balanceRows = computed(() => buildEmployeeBalanceRows(balanceResponse.value))
const requestRows = computed(() => buildOwnLeaveRequestRows(leaveRequests.value))
const leaveTypeOptions = computed(() => buildOwnLeaveTypeOptions(leaveTypes.value))
const employeeOptions = computed(() => buildSelfEmployeeOptions(profile.value))
const isCancelOpen = computed(() => cancelTarget.value !== null)
const cancelMessage = computed(() =>
  isCancelOpen.value ? buildLeaveDecisionMessage(cancelTarget.value, LEAVE_ACTION_CANCEL) : '',
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadBalances() {
  const requestId = ++balancesRequestId
  isBalancesLoading.value = true
  try {
    const balancesResponse = await fetchMyLeaveBalances(Number(year.value))
    if (requestId !== balancesRequestId) return
    balanceResponse.value = balancesResponse
  } catch (error) {
    if (requestId !== balancesRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === balancesRequestId) isBalancesLoading.value = false
  }
}

async function loadRequests() {
  const requestId = ++requestsRequestId
  isRequestsLoading.value = true
  try {
    const listResponse = await fetchMyLeaveRequests({ page: requestPage.value })
    if (requestId !== requestsRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      requestPage.value = listResponse.meta.last_page
      loadRequests()
      return
    }
    leaveRequests.value = listResponse?.leave_requests ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== requestsRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === requestsRequestId) isRequestsLoading.value = false
  }
}

async function loadLeaveTypes() {
  try {
    const typeResponse = await fetchMyLeaveTypes()
    leaveTypes.value = typeResponse?.leave_types ?? []
  } catch (error) {
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  }
}

async function loadProfile() {
  try {
    const profileResponse = await fetchMyProfile()
    profile.value = profileResponse?.profile ?? null
    selfProfileStore.replaceProfile(profile.value)
  } catch (error) {
    profile.value = null
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  }
}

function reloadAll() {
  loadBalances()
  loadRequests()
}

function changeYear(nextYear) {
  year.value = nextYear
  loadBalances()
}

function changePage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  requestPage.value = nextPage
  loadRequests()
}

function handleSaved() {
  isFormOpen.value = false
  requestPage.value = FIRST_PAGE
  reloadAll()
}

function askCancel(row) {
  cancelTarget.value = row.request
}

async function confirmCancel() {
  if (isCancelling.value || cancelTarget.value === null) return
  isCancelling.value = true
  try {
    await cancelMyLeaveRequest(cancelTarget.value.id)
    toast.success(CANCEL_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, CANCEL_FAILED_MESSAGE)
  } finally {
    isCancelling.value = false
    cancelTarget.value = null
    reloadAll()
  }
}

onMounted(async () => {
  await loadProfile()
  if (profile.value === null) return
  loadLeaveTypes()
  reloadAll()
})
</script>

<template>
  <p v-if="failureText" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted" role="status">
    {{ failureText }}
  </p>
  <div v-else class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ BALANCES_TITLE }}</h2>
        <div class="flex flex-wrap items-center gap-2">
          <label :for="YEAR_SELECT_ID" class="text-sm font-semibold text-ink">{{ YEAR_LABEL }}</label>
          <select :id="YEAR_SELECT_ID" :value="year" :class="INPUT_CLASS" :disabled="isBalancesLoading" @change="changeYear($event.target.value)">
            <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
          </select>
          <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="profile === null" @click="isFormOpen = true">
            <Plus :size="16" aria-hidden="true" />
            {{ FILE_LEAVE_LABEL }}
          </button>
        </div>
      </div>
      <DataTable
        :columns="OWN_LEAVE_BALANCE_COLUMNS"
        :rows="balanceRows"
        :row-key="ROW_KEY"
        :empty-text="EMPTY_BALANCES_TEXT"
        :is-loading="isBalancesLoading"
      >
        <template #cell-type="{ value }"><span class="font-semibold">{{ value }}</span></template>
        <template v-for="numberKey in NUMBER_COLUMN_KEYS" :key="numberKey" #[`cell-${numberKey}`]="{ row, value }">
          <span :class="numberKey === AVAILABLE_KEY && row.isAvailableNegative ? 'text-danger' : ''" class="whitespace-nowrap tabular-nums">
            {{ value }}
          </span>
        </template>
      </DataTable>
    </section>

    <section class="rounded-lg border border-line bg-surface">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ REQUESTS_TITLE }}</h2>
      </div>
      <DataTable
        :columns="OWN_LEAVE_REQUEST_COLUMNS"
        :rows="requestRows"
        :row-key="ROW_KEY"
        :empty-text="EMPTY_REQUESTS_TEXT"
        :is-loading="isRequestsLoading"
      >
        <template #cell-dates="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-days="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-status="{ row }">
          <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
        </template>
        <template #actions="{ row }">
          <div class="flex justify-end">
            <button v-if="row.canCancel" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" :disabled="isCancelling" @click="askCancel(row)">
              {{ CANCEL_LABEL }}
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
        :is-disabled="isRequestsLoading"
        @change-page="changePage"
      />
    </section>

    <LeaveRequestFormModalView
      :is-open="isFormOpen"
      is-self-service
      :employee-id="profile?.id ?? null"
      :employee-options="employeeOptions"
      :leave-type-options="leaveTypeOptions"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />
    <ConfirmDialog
      :is-open="isCancelOpen"
      :title="CANCEL_DIALOG_TITLE"
      :message="cancelMessage"
      :confirm-label="CANCEL_DIALOG_LABEL"
      is-destructive
      :is-loading="isCancelling"
      @confirm="confirmCancel"
      @cancel="cancelTarget = null"
    />
  </div>
</template>
