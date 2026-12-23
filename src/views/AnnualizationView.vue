<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { SquareSigma } from '@lucide/vue'
import AccountingYearPicker from '@/components/AccountingYearPicker.vue'
import AnnualizationTable from '@/components/AnnualizationTable.vue'
import DataTable from '@/components/DataTable.vue'
import TabList from '@/components/TabList.vue'
import TablePagination from '@/components/TablePagination.vue'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAnnualizationPreview, fetchTaxAnnualizations } from '@/services/yearEndPayrollService.js'
import PreviousEmployerIncomeModalView from '@/views/PreviousEmployerIncomeModalView.vue'
import YearEndRunModalView from '@/views/YearEndRunModalView.vue'
import {
  ACCOUNTING_YEAR_MAX,
  ACCOUNTING_YEAR_MIN,
  buildYearQuery,
  findYearError,
  parseYearText,
  readYearQuery,
} from '@/utils/accountingPeriodDisplay.js'
import {
  TAX_ANNUALIZATION_COLUMNS,
  buildAnnualizationParams,
  buildAnnualizationRows,
  buildTaxAnnualizationRows,
} from '@/utils/annualizationDisplay.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { RUN_PURPOSE_ANNUALIZATION } from '@/utils/payrollRunDisplay.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const TAB_PREVIEW = 'preview'
const TAB_RESULTS = 'results'
const TABS = Object.freeze([
  Object.freeze({ key: TAB_PREVIEW, label: 'Preview' }),
  Object.freeze({ key: TAB_RESULTS, label: 'Stored results' }),
])
const TAB_ID_PREFIX = 'annualization'
const SECTION_TITLE = 'Annualization'
const CREATE_LABEL = 'Create annualization run'
const SEARCH_ID = 'annualization-search'
const SEARCH_DEBOUNCE_MS = 300
const YEAR_STEP = 1
const ROW_KEY = 'key'
const RESULTS_EMPTY_TEXT = 'No annualization results stored for this year.'
const PREVIEW_FAILED_MESSAGE = 'Could not load the annualization preview.'
const RESULTS_FAILED_MESSAGE = 'Could not load the stored annualization results.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const MONEY_CELL_CLASS = 'block whitespace-nowrap text-right tabular-nums'
const LINK_CLASS =
  'font-mono text-xs font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const route = useRoute()
const router = useRouter()
const toast = useToast()

const defaultYear = getManilaTodayIso(new Date()).slice(0, 4)
const activeTab = ref(TAB_PREVIEW)
const previewEmployees = ref([])
const results = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref({ year: defaultYear, search: '', page: FIRST_PAGE })
const yearText = ref(defaultYear)
const yearError = ref('')
const isLoading = ref(false)
const isRunOpen = ref(false)
const incomeEmployee = ref(null)
let listRequestId = 0
let debounceTimer = null

const isPreviewTab = computed(() => activeTab.value === TAB_PREVIEW)
const previewRows = computed(() => buildAnnualizationRows(previewEmployees.value))
const resultRows = computed(() => buildTaxAnnualizationRows(results.value))
const runYear = computed(() => parseYearText(filters.value.year))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyListResponse(listResponse) {
  previewEmployees.value = isPreviewTab.value ? (listResponse?.employees ?? []) : []
  results.value = isPreviewTab.value ? [] : (listResponse?.tax_annualizations ?? [])
  pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
}

async function loadList() {
  const requestId = ++listRequestId
  const listParams = buildAnnualizationParams(filters.value)
  isLoading.value = true
  try {
    const listResponse = isPreviewTab.value ? await fetchAnnualizationPreview(listParams) : await fetchTaxAnnualizations(listParams)
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadList()
      return
    }
    applyListResponse(listResponse)
  } catch (error) {
    if (requestId !== listRequestId) return
    applyListResponse(null)
    toastRequestError(error, isPreviewTab.value ? PREVIEW_FAILED_MESSAGE : RESULTS_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeYear(nextYearText) {
  yearText.value = nextYearText
  yearError.value = findYearError(nextYearText)
  if (yearError.value !== '') return
  router.replace({ query: buildYearQuery(parseYearText(nextYearText)) })
}

function stepYear(yearDelta) {
  const steppedYear = (parseYearText(yearText.value) ?? Number(defaultYear)) + yearDelta
  if (steppedYear < ACCOUNTING_YEAR_MIN || steppedYear > ACCOUNTING_YEAR_MAX) return
  changeYear(String(steppedYear))
}

function updateSearch(searchText) {
  filters.value = { ...filters.value, search: searchText, page: FIRST_PAGE }
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(loadList, SEARCH_DEBOUNCE_MS)
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadList()
}

function applyRouteYear() {
  const nextYear = String(readYearQuery(route.query) ?? defaultYear)
  yearText.value = nextYear
  yearError.value = ''
  filters.value = { ...filters.value, year: nextYear, page: FIRST_PAGE }
  loadList()
}

function reloadAfterRefusal() {
  isRunOpen.value = false
  loadList()
}

watch(() => route.query.year, applyRouteYear, { immediate: true })
watch(activeTab, () => {
  filters.value = { ...filters.value, page: FIRST_PAGE }
  loadList()
})
onBeforeUnmount(() => clearTimeout(debounceTimer))
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
        <button v-if="isPreviewTab" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="runYear === null" @click="isRunOpen = true">
          <SquareSigma :size="16" aria-hidden="true" />
          {{ CREATE_LABEL }}
        </button>
      </div>
      <TabList v-model="activeTab" :tabs="TABS" :id-prefix="TAB_ID_PREFIX" />
      <div class="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-2">
        <AccountingYearPicker
          :year-text="yearText"
          :year-error="yearError"
          @update:year-text="changeYear"
          @previous="stepYear(-YEAR_STEP)"
          @next="stepYear(YEAR_STEP)"
        />
        <div>
          <label :for="SEARCH_ID" class="mb-1 block text-sm font-semibold text-ink">Search employees</label>
          <input :id="SEARCH_ID" type="search" autocomplete="off" :value="filters.search" :class="INPUT_CLASS" @input="updateSearch($event.target.value)" />
        </div>
      </div>
      <div :id="`${TAB_ID_PREFIX}-panel-${activeTab}`" role="tabpanel" :aria-labelledby="`${TAB_ID_PREFIX}-tab-${activeTab}`">
        <AnnualizationTable v-if="isPreviewTab" :rows="previewRows" :is-loading="isLoading" @edit-previous-employer="incomeEmployee = $event" />
        <DataTable v-else :columns="TAX_ANNUALIZATION_COLUMNS" :rows="resultRows" :row-key="ROW_KEY" :empty-text="RESULTS_EMPTY_TEXT" :is-loading="isLoading">
          <template #cell-employee="{ row }">{{ row.employeeText }}</template>
          <template #cell-year="{ row }"><span class="tabular-nums">{{ row.yearText }}</span></template>
          <template #cell-annual_taxable_compensation="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.annualTaxableText }}</span></template>
          <template #cell-annual_tax_due="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.annualTaxText }}</span></template>
          <template #cell-total_tax_withheld="{ row }"><span :class="MONEY_CELL_CLASS">{{ row.totalWithheldText }}</span></template>
          <template #cell-adjustment="{ row }">
            <span :class="[CHIP_CLASS, row.adjustmentChip.colorClass]">{{ row.adjustmentChip.label }}</span>
            <span class="ml-2 whitespace-nowrap tabular-nums">{{ row.adjustmentChip.amountText }}</span>
          </template>
          <template #cell-run="{ row }">
            <RouterLink v-if="row.runId !== null" :to="{ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(row.runId) } }" :class="LINK_CLASS">
              {{ row.runText }}
            </RouterLink>
          </template>
          <template #cell-updated_at="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.updatedAtText }}</span></template>
        </DataTable>
      </div>
      <TablePagination
        v-if="pageMeta.total > 0"
        :current-page="pageMeta.current_page"
        :last-page="pageMeta.last_page"
        :per-page="pageMeta.per_page"
        :total="pageMeta.total"
        :is-disabled="isLoading"
        @change-page="changePage"
      />
    </section>

    <YearEndRunModalView
      :is-open="isRunOpen"
      :purpose="RUN_PURPOSE_ANNUALIZATION"
      :year="runYear"
      @close="isRunOpen = false"
      @reload="reloadAfterRefusal"
    />
    <PreviousEmployerIncomeModalView
      :is-open="incomeEmployee !== null"
      :employee="incomeEmployee"
      :default-year="filters.year"
      @close="incomeEmployee = null"
      @changed="loadList"
    />
  </div>
</template>
