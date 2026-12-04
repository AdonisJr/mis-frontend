<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import CloseoutFilterBar from '@/components/CloseoutFilterBar.vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchCloseouts } from '@/services/closeoutService.js'
import { fetchPaymentRecorders } from '@/services/paymentService.js'
import { CLOSEOUT_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import {
  CHANGED_AFTER_CLOSE_CHIP,
  CLOSEOUT_COLUMNS,
  formatOverShort,
  getCloseoutStatusChip,
} from '@/utils/closeoutDisplay.js'
import {
  applyCloseoutCashierChange,
  applyCloseoutDateFromChange,
  applyCloseoutDateToChange,
  applyCloseoutStatusChange,
  buildCloseoutListParams,
  createCloseoutFilters,
} from '@/utils/closeoutSearch.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { findJournalDateRangeError } from '@/utils/journalEntrySearch.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const PANEL_TITLE = 'Day-end closeouts'
const EMPTY_TEXT = 'No closeouts match the filters.'
const LOAD_FAILED_MESSAGE = 'Could not load closeouts.'
const CASHIERS_FAILED_MESSAGE = 'Could not load the cashier list.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'rounded-md font-semibold tabular-nums text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const closeouts = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createCloseoutFilters())
const cashiers = ref([])
const isListLoading = ref(false)
let listRequestId = 0

const toast = useToast()

const dateRangeError = computed(() => findJournalDateRangeError(filters.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCloseouts() {
  const listParams = buildCloseoutListParams(filters.value)
  // an invalid date range shows its inline error and keeps the old rows
  if (!listParams) return
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchCloseouts(listParams)
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadCloseouts()
      return
    }
    closeouts.value = listResponse?.cashier_closeouts ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadCashiers() {
  try {
    const recorderResponse = await fetchPaymentRecorders()
    cashiers.value = recorderResponse?.recorders ?? []
  } catch (error) {
    toastRequestError(error, CASHIERS_FAILED_MESSAGE)
  }
}

function changeDateFrom(nextDate) {
  filters.value = applyCloseoutDateFromChange(filters.value, nextDate)
  loadCloseouts()
}

function changeDateTo(nextDate) {
  filters.value = applyCloseoutDateToChange(filters.value, nextDate)
  loadCloseouts()
}

function changeCashier(nextCashierId) {
  filters.value = applyCloseoutCashierChange(filters.value, nextCashierId)
  loadCloseouts()
}

function changeStatus(nextStatus) {
  filters.value = applyCloseoutStatusChange(filters.value, nextStatus)
  loadCloseouts()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadCloseouts()
}

onMounted(() => {
  loadCloseouts()
  loadCashiers()
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
    </div>
    <CloseoutFilterBar
      :date-from="filters.dateFrom"
      :date-to="filters.dateTo"
      :cashier-id="filters.cashierId"
      :status="filters.status"
      :cashiers="cashiers"
      @update:date-from="changeDateFrom"
      @update:date-to="changeDateTo"
      @update:cashier-id="changeCashier"
      @update:status="changeStatus"
    />
    <p v-if="dateRangeError" role="alert" class="border-b border-line px-4 py-2 text-xs text-danger">
      {{ dateRangeError }}
    </p>
    <DataTable :columns="CLOSEOUT_COLUMNS" :rows="closeouts" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-business_date="{ row }">
        <RouterLink :to="{ name: CLOSEOUT_DETAIL_ROUTE_NAME, params: { closeoutId: row.id } }" :class="LINK_CLASS">
          {{ formatDisplayDate(row.business_date) }}
        </RouterLink>
      </template>
      <template #cell-cashier="{ row }">{{ row.cashier?.name ?? NO_VALUE_LABEL }}</template>
      <template #cell-status="{ row }">
        <div class="flex flex-wrap items-center gap-1.5">
          <span v-if="getCloseoutStatusChip(row.status)" :class="[CHIP_CLASS, getCloseoutStatusChip(row.status).colorClass]">
            {{ getCloseoutStatusChip(row.status).label }}
          </span>
          <span v-if="row.is_changed_after_close" :class="[CHIP_CLASS, CHANGED_AFTER_CLOSE_CHIP.colorClass]">
            {{ CHANGED_AFTER_CLOSE_CHIP.label }}
          </span>
        </div>
      </template>
      <template #cell-counted_total="{ row }">
        <span class="block text-right tabular-nums">{{ formatPeso(row.counted_total) }}</span>
      </template>
      <template #cell-over_short="{ row }">
        <span class="tabular-nums">{{ formatOverShort(row.over_short) }}</span>
      </template>
      <template #cell-submitted_at="{ row }">
        <span class="tabular-nums">{{ formatTimestampDate(row.submitted_at) }}</span>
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
</template>
