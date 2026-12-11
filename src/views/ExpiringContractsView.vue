<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import { EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchExpiringContracts } from '@/services/employmentContractService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  EXPIRING_CONTRACT_COLUMNS,
  EXPIRING_DAYS_OPTIONS,
  formatContractPeriod,
} from '@/utils/employeeFileDisplay.js'
import {
  EMPLOYMENT_TYPE_OPTIONS,
  formatEmployeeName,
  getOptionLabel,
} from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const DEFAULT_DAYS = '30'
const DAYS_FILTER_ID = 'expiring-contracts-days'
const EMPTY_TEXT = 'No contracts end in this period.'
const LOAD_FAILED_MESSAGE = 'Could not load the expiring contracts.'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LINK_CLASS =
  'font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const contracts = ref([])
const pageMeta = ref(createEmptyPageMeta())
const days = ref(DEFAULT_DAYS)
const page = ref(FIRST_PAGE)
const isListLoading = ref(false)
let listRequestId = 0

const toast = useToast()

const listParams = computed(() => ({ days: Number(days.value), page: page.value }))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadContracts() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchExpiringContracts(listParams.value)
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      page.value = listResponse.meta.last_page
      loadContracts()
      return
    }
    contracts.value = listResponse?.contracts ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function changeDays(nextDays) {
  days.value = nextDays
  page.value = FIRST_PAGE
  loadContracts()
}

function changePage(nextPage) {
  page.value = applyPageChange({ page: page.value }, nextPage).page
  loadContracts()
}

onMounted(loadContracts)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Expiring contracts</h2>
    </div>
    <div class="border-b border-line px-4 py-3 sm:w-64">
      <label :for="DAYS_FILTER_ID" class="mb-1 block text-sm font-semibold text-ink">Ending within</label>
      <select
        :id="DAYS_FILTER_ID"
        :value="days"
        :class="INPUT_CLASS"
        :disabled="isListLoading"
        @change="changeDays($event.target.value)"
      >
        <option v-for="option in EXPIRING_DAYS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
      </select>
    </div>
    <DataTable
      :columns="EXPIRING_CONTRACT_COLUMNS"
      :rows="contracts"
      :row-key="ROW_KEY"
      :empty-text="EMPTY_TEXT"
      :is-loading="isListLoading"
    >
      <template #cell-employee="{ row }">
        <RouterLink
          :to="{ name: EMPLOYEE_DETAIL_ROUTE_NAME, params: { employeeId: row.employee.id } }"
          :class="LINK_CLASS"
        >
          {{ formatEmployeeName(row.employee) }}
        </RouterLink>
      </template>
      <template #cell-contract_type="{ value }">{{ getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, value) }}</template>
      <template #cell-period="{ row }">{{ formatContractPeriod(row) }}</template>
      <template #cell-position="{ row }">{{ row.position?.title ?? NO_VALUE_LABEL }}</template>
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
