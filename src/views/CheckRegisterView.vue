<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import CheckRegisterFilterBar from '@/components/CheckRegisterFilterBar.vue'
import DataTable from '@/components/DataTable.vue'
import ReportActions from '@/components/ReportActions.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { fetchAllAccounts } from '@/services/accountService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchCheckRegister } from '@/services/reportService.js'
import {
  CHECK_REGISTER_COLUMNS,
  CHECK_REGISTER_TOTAL_COLUMNS,
  GRAND_TOTAL_KEY,
  buildCheckRegisterCsv,
  buildCheckRegisterParams,
  buildCheckRegisterPrintItems,
  buildCheckRegisterRows,
  buildCheckRegisterTotalRows,
  buildVoucherDetailLink,
  createCheckRegisterFilters,
} from '@/utils/checkRegisterDisplay.js'
import { buildCsvFileName, downloadCsvFile } from '@/utils/csvExport.js'
import { listSourceAccounts } from '@/utils/disbursementVoucherForm.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { listAccountOptions } from '@/utils/journalEntryDisplay.js'
import { findReportRangeError } from '@/utils/reportDisplay.js'

const REPORT_TITLE = 'Check register'
const REPORT_SLUG = 'check-register'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No released vouchers in this range.'
const TOTALS_TITLE = 'Totals by source account (voided excluded)'
const TOTALS_EMPTY_TEXT = 'No totals in this range.'
const LOAD_FAILED_MESSAGE = 'Could not load the check register.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the source accounts.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const AMOUNT_CELL_CLASS = 'block text-right tabular-nums'
const LINK_CLASS =
  'rounded-md font-mono text-xs font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const AMOUNT_KEYS = Object.freeze([
  { columnKey: 'gross_amount', rowKey: 'grossText' },
  { columnKey: 'withholding_tax_amount', rowKey: 'withholdingText' },
  { columnKey: 'net_amount', rowKey: 'netText' },
])

const filters = ref(createCheckRegisterFilters(toIsoDate(new Date())))
const checkRegister = ref(null)
const assetAccounts = ref([])
const isLoading = ref(false)
let registerRequestId = 0

const toast = useToast()

const rangeError = computed(() => findReportRangeError(filters.value))
const sourceAccounts = computed(() => listSourceAccounts(assetAccounts.value))
const sourceAccountOptions = computed(() => listAccountOptions(sourceAccounts.value))
const registerRows = computed(() => buildCheckRegisterRows(checkRegister.value))
const totalRows = computed(() => buildCheckRegisterTotalRows(checkRegister.value))
const isActionsDisabled = computed(() => isLoading.value || checkRegister.value === null)
const printItems = computed(() => buildCheckRegisterPrintItems(filters.value, sourceAccounts.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCheckRegister() {
  const checkRegisterParams = buildCheckRegisterParams(filters.value)
  const requestId = ++registerRequestId
  if (checkRegisterParams === null) {
    checkRegister.value = null
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const registerResponse = await fetchCheckRegister(checkRegisterParams)
    if (requestId !== registerRequestId) return
    checkRegister.value = registerResponse?.check_register ?? null
  } catch (error) {
    if (requestId !== registerRequestId) return
    checkRegister.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === registerRequestId) isLoading.value = false
  }
}

async function loadSourceOptions() {
  try {
    const accountResponse = await fetchAllAccounts({ status: 'active', type: 'asset' })
    assetAccounts.value = accountResponse?.accounts ?? []
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function changeFilter(filterKey, nextValue) {
  filters.value = { ...filters.value, [filterKey]: nextValue }
  loadCheckRegister()
}

function printReport() {
  window.print()
}

function downloadReportCsv() {
  downloadCsvFile(buildCsvFileName(REPORT_SLUG, filters.value.to), buildCheckRegisterCsv(checkRegister.value))
}

onMounted(() => {
  loadSourceOptions()
  loadCheckRegister()
})
</script>

<template>
  <section class="print-page-class-record rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <ReportActions :is-disabled="isActionsDisabled" @print="printReport" @download-csv="downloadReportCsv" />
    </div>
    <CheckRegisterFilterBar
      :from="filters.from"
      :to="filters.to"
      :source-account-id="filters.sourceAccountId"
      :payment-method="filters.paymentMethod"
      :source-account-options="sourceAccountOptions"
      :range-error="rangeError"
      @update:from="changeFilter('from', $event)"
      @update:to="changeFilter('to', $event)"
      @update:source-account-id="changeFilter('sourceAccountId', $event)"
      @update:payment-method="changeFilter('paymentMethod', $event)"
    />
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />

    <DataTable
      :columns="CHECK_REGISTER_COLUMNS"
      :rows="registerRows"
      :row-key="ROW_KEY"
      :empty-text="EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template #cell-release_date="{ row }">
        <span class="whitespace-nowrap tabular-nums" :class="row.textClass">{{ row.dateText }}</span>
      </template>
      <template #cell-voucher_number="{ row }">
        <RouterLink :to="buildVoucherDetailLink(row)" :class="[LINK_CLASS, row.textClass]">{{ row.numberText }}</RouterLink>
      </template>
      <template #cell-payee="{ row }">
        <span :class="row.textClass">{{ row.payeeName }}</span>
      </template>
      <template #cell-reference="{ row }">
        <span class="font-mono text-xs" :class="row.textClass">{{ row.referenceText }}</span>
      </template>
      <template #cell-particulars="{ row }">
        <span class="block max-w-64 truncate" :class="row.textClass" :title="row.particulars">{{ row.particulars }}</span>
      </template>
      <template v-for="amountKey in AMOUNT_KEYS" :key="amountKey.columnKey" #[`cell-${amountKey.columnKey}`]="{ row }">
        <span :class="[AMOUNT_CELL_CLASS, row.textClass]">{{ row[amountKey.rowKey] }}</span>
      </template>
      <template #cell-status="{ row }">
        <span v-if="row.statusChip" :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
    </DataTable>

    <div v-if="checkRegister" class="border-t border-line">
      <h3 class="px-4 pt-3 text-sm font-bold text-ink">{{ TOTALS_TITLE }}</h3>
      <DataTable
        :columns="CHECK_REGISTER_TOTAL_COLUMNS"
        :rows="totalRows"
        :row-key="ROW_KEY"
        :empty-text="TOTALS_EMPTY_TEXT"
        :is-loading="isLoading"
      >
        <template #cell-source_account="{ row }">
          <span :class="{ 'font-bold': row.key === GRAND_TOTAL_KEY }">{{ row.sourceText }}</span>
        </template>
        <template #cell-voucher_count="{ row }">
          <span :class="AMOUNT_CELL_CLASS">{{ row.countText }}</span>
        </template>
        <template v-for="amountKey in AMOUNT_KEYS" :key="amountKey.columnKey" #[`cell-${amountKey.columnKey}`]="{ row }">
          <span :class="[AMOUNT_CELL_CLASS, { 'font-bold': row.key === GRAND_TOTAL_KEY }]">{{ row[amountKey.rowKey] }}</span>
        </template>
      </DataTable>
    </div>
  </section>
</template>
