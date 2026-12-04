<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import BankDepositFilterBar from '@/components/BankDepositFilterBar.vue'
import BankDepositRowActions from '@/components/BankDepositRowActions.vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import UndepositedPanel from '@/components/UndepositedPanel.vue'
import BankDepositFormModalView from '@/views/BankDepositFormModalView.vue'
import BankDepositVoidModalView from '@/views/BankDepositVoidModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchBankDeposits, fetchUndepositedCollections } from '@/services/bankDepositService.js'
import { BANK_DEPOSIT_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import {
  BANK_DEPOSIT_COLUMNS,
  buildUndepositedRows,
  readUndepositedTotalText,
} from '@/utils/bankDepositDisplay.js'
import {
  applyBankDepositDateFromChange,
  applyBankDepositDateToChange,
  applyBankDepositSearchChange,
  applyBankDepositStatusChange,
  buildBankDepositListParams,
  createBankDepositFilters,
} from '@/utils/bankDepositSearch.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { findJournalDateRangeError } from '@/utils/journalEntrySearch.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { getPaymentStatusChip, isPaymentVoided } from '@/utils/paymentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import {
  applyPageChange,
  isPageBeyondLast,
  normalizeSearchText,
} from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const PANEL_TITLE = 'Bank deposits'
const NEW_DEPOSIT_LABEL = 'New deposit'
const EMPTY_TEXT = 'No deposits match the filters.'
const SEARCH_DEBOUNCE_MS = 300
const LOAD_FAILED_MESSAGE = 'Could not load bank deposits.'
const PANEL_FAILED_MESSAGE = 'Could not load the undeposited collections.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const deposits = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createBankDepositFilters())
const searchInput = ref('')
const isListLoading = ref(false)
const undepositedRows = ref([])
const undepositedTotalText = ref(formatPeso('0.00'))
const isPanelLoading = ref(false)
const isFormOpen = ref(false)
const voidingDeposit = ref(null)
let listRequestId = 0
let panelRequestId = 0
let searchDebounceTimer = null

const toast = useToast()
const router = useRouter()

const dateRangeError = computed(() => findJournalDateRangeError(filters.value))
const isVoidOpen = computed(() => voidingDeposit.value !== null)
const canCreateDeposit = computed(() => !isPanelLoading.value && undepositedRows.value.length > 0)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDeposits() {
  const listParams = buildBankDepositListParams(filters.value)
  // an invalid date range shows its inline error and keeps the old rows
  if (!listParams) return
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchBankDeposits(listParams)
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadDeposits()
      return
    }
    deposits.value = listResponse?.bank_deposits ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadUndeposited() {
  const requestId = ++panelRequestId
  isPanelLoading.value = true
  try {
    const panelResponse = await fetchUndepositedCollections()
    if (requestId !== panelRequestId) return
    undepositedRows.value = buildUndepositedRows(panelResponse?.undeposited_closeouts)
    undepositedTotalText.value = readUndepositedTotalText(panelResponse)
  } catch (error) {
    if (requestId !== panelRequestId) return
    toastRequestError(error, PANEL_FAILED_MESSAGE)
  } finally {
    if (requestId === panelRequestId) isPanelLoading.value = false
  }
}

function reloadAll() {
  loadDeposits()
  loadUndeposited()
}

function changeDateFrom(nextDate) {
  filters.value = applyBankDepositDateFromChange(filters.value, nextDate)
  loadDeposits()
}

function changeDateTo(nextDate) {
  filters.value = applyBankDepositDateToChange(filters.value, nextDate)
  loadDeposits()
}

function changeStatus(nextStatus) {
  filters.value = applyBankDepositStatusChange(filters.value, nextStatus)
  loadDeposits()
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === filters.value.search) return
  filters.value = applyBankDepositSearchChange(filters.value, searchInput.value)
  loadDeposits()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadDeposits()
}

function openDeposit(depositId) {
  router.push({ name: BANK_DEPOSIT_DETAIL_ROUTE_NAME, params: { depositId } })
}

function closeForm() {
  isFormOpen.value = false
  loadUndeposited()
}

function handleSaved() {
  isFormOpen.value = false
  reloadAll()
}

function handleVoidChanged() {
  voidingDeposit.value = null
  reloadAll()
}

onMounted(reloadAll)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <div class="space-y-4">
    <UndepositedPanel :rows="undepositedRows" :total-text="undepositedTotalText" :is-loading="isPanelLoading" />

    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="!canCreateDeposit" @click="isFormOpen = true">
          <Plus :size="16" aria-hidden="true" />
          {{ NEW_DEPOSIT_LABEL }}
        </button>
      </div>
      <BankDepositFilterBar
        :date-from="filters.dateFrom"
        :date-to="filters.dateTo"
        :status="filters.status"
        :search="searchInput"
        @update:date-from="changeDateFrom"
        @update:date-to="changeDateTo"
        @update:status="changeStatus"
        @update:search="updateSearchInput"
      />
      <p v-if="dateRangeError" role="alert" class="border-b border-line px-4 py-2 text-xs text-danger">
        {{ dateRangeError }}
      </p>
      <DataTable :columns="BANK_DEPOSIT_COLUMNS" :rows="deposits" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
        <template #cell-deposit_number="{ row }">
          <span class="font-mono text-xs tabular-nums">{{ row.deposit_number }}</span>
        </template>
        <template #cell-deposit_date="{ row }">
          <span class="tabular-nums">{{ formatDisplayDate(row.deposit_date) }}</span>
        </template>
        <template #cell-bank_account="{ row }">{{ row.bank_account?.name ?? NO_VALUE_LABEL }}</template>
        <template #cell-slip_reference="{ row }">
          <span class="font-mono text-xs">{{ row.slip_reference }}</span>
        </template>
        <template #cell-amount="{ row }">
          <span class="block text-right tabular-nums" :class="isPaymentVoided(row) ? 'text-ink-muted line-through' : ''">
            {{ formatPeso(row.amount) }}
          </span>
        </template>
        <template #cell-recorded_by="{ row }">{{ row.recorded_by?.name ?? NO_VALUE_LABEL }}</template>
        <template #cell-status="{ row }">
          <span :class="[CHIP_CLASS, getPaymentStatusChip(row).colorClass]">{{ getPaymentStatusChip(row).label }}</span>
        </template>
        <template #actions="{ row }">
          <BankDepositRowActions :deposit="row" @open="openDeposit(row.id)" @void="voidingDeposit = row" />
        </template>
      </DataTable>
      <TablePagination
        v-if="pageMeta.total > 0"
        :current-page="pageMeta.current_page"
        :last-page="pageMeta.last_page"
        :per-page="pageMeta.per_page"
        :total="pageMeta.total"
        :is-disabled="isListLoading"
        @change-page="changePage"
      />
    </section>

    <BankDepositFormModalView :is-open="isFormOpen" @close="closeForm" @saved="handleSaved" />
    <BankDepositVoidModalView :is-open="isVoidOpen" :deposit="voidingDeposit" @close="voidingDeposit = null" @changed="handleVoidChanged" />
  </div>
</template>
