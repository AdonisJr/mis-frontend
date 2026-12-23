<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Gift } from '@lucide/vue'
import AccountingYearPicker from '@/components/AccountingYearPicker.vue'
import TablePagination from '@/components/TablePagination.vue'
import ThirteenthMonthTable from '@/components/ThirteenthMonthTable.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchThirteenthMonthPreview } from '@/services/yearEndPayrollService.js'
import TaxExemptionCeilingsPanelView from '@/views/TaxExemptionCeilingsPanelView.vue'
import YearEndRunModalView from '@/views/YearEndRunModalView.vue'
import {
  ACCOUNTING_YEAR_MAX,
  ACCOUNTING_YEAR_MIN,
  buildYearQuery,
  findYearError,
  parseYearText,
  readYearQuery,
} from '@/utils/accountingPeriodDisplay.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { RUN_PURPOSE_THIRTEENTH_MONTH } from '@/utils/payrollRunDisplay.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'
import {
  buildThirteenthMonthParams,
  buildThirteenthMonthRows,
  buildThirteenthMonthSummaryItems,
} from '@/utils/thirteenthMonthDisplay.js'
import { PART_PERCENT_MESSAGE, parsePartPercent } from '@/utils/yearEndRunForm.js'

const SECTION_TITLE = '13th-month pay'
const CREATE_LABEL = 'Create 13th-month run'
const SPLIT_HELP =
  'Split payment: create a run with a percent now and one without a percent later; the later run pays what is left.'
const PERCENT_ID = 'thirteenth-month-percent'
const SEARCH_ID = 'thirteenth-month-search'
const SEARCH_DEBOUNCE_MS = 300
const YEAR_STEP = 1
const LOAD_FAILED_MESSAGE = 'Could not load the 13th-month preview.'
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
const preview = ref(null)
const pageMeta = ref(createEmptyPageMeta())
const filters = ref({ year: defaultYear, percent: '', search: '', page: FIRST_PAGE })
const yearText = ref(defaultYear)
const yearError = ref('')
const isLoading = ref(false)
const isRunOpen = ref(false)
let previewRequestId = 0
let debounceTimer = null

const rows = computed(() => buildThirteenthMonthRows(preview.value?.employees))
const summaryItems = computed(() => buildThirteenthMonthSummaryItems(preview.value?.thirteenth_month))
const percentError = computed(() => (Number.isNaN(parsePartPercent(filters.value.percent)) ? PART_PERCENT_MESSAGE : ''))
const runYear = computed(() => parseYearText(filters.value.year))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPreview() {
  const requestId = ++previewRequestId
  isLoading.value = true
  try {
    const previewResponse = await fetchThirteenthMonthPreview(buildThirteenthMonthParams(filters.value))
    if (requestId !== previewRequestId) return
    if (isPageBeyondLast(previewResponse?.meta)) {
      filters.value = applyPageChange(filters.value, previewResponse.meta.last_page)
      loadPreview()
      return
    }
    preview.value = previewResponse
    pageMeta.value = previewResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== previewRequestId) return
    preview.value = null
    pageMeta.value = createEmptyPageMeta()
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === previewRequestId) isLoading.value = false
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

function updateFilter(filterKey, filterValue) {
  filters.value = { ...filters.value, [filterKey]: filterValue, page: FIRST_PAGE }
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(loadPreview, SEARCH_DEBOUNCE_MS)
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadPreview()
}

function applyRouteYear() {
  const nextYear = String(readYearQuery(route.query) ?? defaultYear)
  yearText.value = nextYear
  yearError.value = ''
  filters.value = { ...filters.value, year: nextYear, page: FIRST_PAGE }
  loadPreview()
}

function reloadAfterRefusal() {
  isRunOpen.value = false
  loadPreview()
}

watch(() => route.query.year, applyRouteYear, { immediate: true })
onBeforeUnmount(() => clearTimeout(debounceTimer))
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="runYear === null" @click="isRunOpen = true">
          <Gift :size="16" aria-hidden="true" />
          {{ CREATE_LABEL }}
        </button>
      </div>
      <div class="grid gap-3 border-b border-line px-4 py-3 sm:grid-cols-3">
        <AccountingYearPicker
          :year-text="yearText"
          :year-error="yearError"
          @update:year-text="changeYear"
          @previous="stepYear(-YEAR_STEP)"
          @next="stepYear(YEAR_STEP)"
        />
        <div>
          <label :for="PERCENT_ID" class="mb-1 block text-sm font-semibold text-ink">Percent (blank = full)</label>
          <input
            :id="PERCENT_ID"
            type="text"
            inputmode="numeric"
            :value="filters.percent"
            :class="INPUT_CLASS"
            class="tabular-nums"
            :aria-invalid="percentError !== ''"
            @input="updateFilter('percent', $event.target.value)"
          />
          <p v-if="percentError" role="alert" class="mt-1 text-xs text-danger">{{ percentError }}</p>
        </div>
        <div>
          <label :for="SEARCH_ID" class="mb-1 block text-sm font-semibold text-ink">Search employees</label>
          <input
            :id="SEARCH_ID"
            type="search"
            autocomplete="off"
            :value="filters.search"
            :class="INPUT_CLASS"
            @input="updateFilter('search', $event.target.value)"
          />
        </div>
      </div>
      <dl v-if="summaryItems.length > 0" class="grid gap-2 border-b border-line px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="item in summaryItems" :key="item.key" class="text-sm">
          <dt class="text-ink-muted">{{ item.label }}</dt>
          <dd class="font-semibold tabular-nums text-ink">{{ item.text }}</dd>
        </div>
      </dl>
      <ThirteenthMonthTable :rows="rows" :is-loading="isLoading" />
      <TablePagination
        v-if="pageMeta.total > 0"
        :current-page="pageMeta.current_page"
        :last-page="pageMeta.last_page"
        :per-page="pageMeta.per_page"
        :total="pageMeta.total"
        :is-disabled="isLoading"
        @change-page="changePage"
      />
      <p class="border-t border-line px-4 py-3 text-xs text-ink-muted">{{ SPLIT_HELP }}</p>
    </section>

    <TaxExemptionCeilingsPanelView @changed="loadPreview" />

    <YearEndRunModalView
      :is-open="isRunOpen"
      :purpose="RUN_PURPOSE_THIRTEENTH_MONTH"
      :year="runYear"
      :percent="filters.percent"
      @close="isRunOpen = false"
      @reload="reloadAfterRefusal"
    />
  </div>
</template>
