<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import DisbursementVoucherFilterBar from '@/components/DisbursementVoucherFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import { DISBURSEMENT_VOUCHER_CREATE_ROUTE_NAME, DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchDisbursementVouchers } from '@/services/disbursementVoucherService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPayees } from '@/services/payeeService.js'
import { DISBURSEMENT_VOUCHER_COLUMNS, buildVoucherRows } from '@/utils/disbursementVoucherDisplay.js'
import {
  applyVoucherFilterChange,
  buildVoucherListParams,
  createVoucherFilters,
} from '@/utils/disbursementVoucherSearch.js'
import { findJournalDateRangeError } from '@/utils/journalEntrySearch.js'
import { listPayeeOptions } from '@/utils/payeeDisplay.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'key'
const PANEL_TITLE = 'Disbursements'
const NEW_VOUCHER_LABEL = 'New voucher'
const EMPTY_TEXT = 'No vouchers match the filters.'
const LOAD_FAILED_MESSAGE = 'Could not load disbursement vouchers.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the payees.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const AMOUNT_CELL_CLASS = 'block text-right tabular-nums'
const LINK_CLASS =
  'rounded-md font-mono text-xs font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const vouchers = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createVoucherFilters())
const payees = ref([])
const isListLoading = ref(false)
let listRequestId = 0

const router = useRouter()
const toast = useToast()

const voucherRows = computed(() => buildVoucherRows(vouchers.value))
const payeeOptions = computed(() => listPayeeOptions(payees.value, null))
const dateRangeError = computed(() => findJournalDateRangeError(filters.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadVouchers() {
  const requestId = ++listRequestId
  const voucherListParams = buildVoucherListParams(filters.value)
  if (voucherListParams === null) {
    isListLoading.value = false
    return
  }
  isListLoading.value = true
  try {
    const listResponse = await fetchDisbursementVouchers(voucherListParams)
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadVouchers()
      return
    }
    vouchers.value = listResponse?.disbursement_vouchers ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadPayeeOptions() {
  try {
    const payeeResponse = await fetchAllPayees({})
    payees.value = payeeResponse?.payees ?? []
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function changeFilter(filterChange) {
  filters.value = applyVoucherFilterChange(filters.value, filterChange)
  loadVouchers()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadVouchers()
}

function openCreateForm() {
  router.push({ name: DISBURSEMENT_VOUCHER_CREATE_ROUTE_NAME })
}

onMounted(() => {
  loadPayeeOptions()
  loadVouchers()
})
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        {{ NEW_VOUCHER_LABEL }}
      </button>
    </div>
    <DisbursementVoucherFilterBar
      :filters="filters"
      :payee-options="payeeOptions"
      :date-range-error="dateRangeError"
      @change="changeFilter"
    />
    <DataTable
      :columns="DISBURSEMENT_VOUCHER_COLUMNS"
      :rows="voucherRows"
      :row-key="ROW_KEY"
      :empty-text="EMPTY_TEXT"
      :is-loading="isListLoading"
    >
      <template #cell-voucher_number="{ row }">
        <RouterLink
          :to="{ name: DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME, params: { voucherId: String(row.voucherId) } }"
          :class="LINK_CLASS"
        >
          {{ row.numberText }}
        </RouterLink>
      </template>
      <template #cell-voucher_date="{ row }">
        <span class="whitespace-nowrap tabular-nums">{{ row.dateText }}</span>
      </template>
      <template #cell-payee="{ row }">{{ row.payeeName }}</template>
      <template #cell-payment_method="{ row }">{{ row.methodText }}</template>
      <template #cell-gross_amount="{ row }">
        <span :class="AMOUNT_CELL_CLASS">{{ row.grossText }}</span>
      </template>
      <template #cell-withholding_tax_amount="{ row }">
        <span :class="AMOUNT_CELL_CLASS">{{ row.withholdingText }}</span>
      </template>
      <template #cell-net_amount="{ row }">
        <span :class="AMOUNT_CELL_CLASS">{{ row.netText }}</span>
      </template>
      <template #cell-status="{ row }">
        <span v-if="row.statusChip" :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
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
