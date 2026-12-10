<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Printer } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import MissingRequirementsFilterBar from '@/components/MissingRequirementsFilterBar.vue'
import ReportPrintHeader from '@/components/ReportPrintHeader.vue'
import { fetchGradeLevels } from '@/services/gradeLevelService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMissingRequirements } from '@/services/reportService.js'
import { fetchAllRequirementTypes } from '@/services/requirementTypeService.js'
import { fetchSchoolYears } from '@/services/schoolYearService.js'
import { fetchAllSections } from '@/services/sectionService.js'
import { fetchActiveTerm, fetchTerms } from '@/services/termService.js'
import { useSchoolYearStore } from '@/stores/schoolYearStore.js'
import { buildSectionOptionLabel } from '@/utils/enrollmentForm.js'
import { listGradeLevelSections, pickDefaultTermId } from '@/utils/enrollmentSearch.js'
import {
  MISSING_REQUIREMENTS_CELL_FIELDS,
  MISSING_REQUIREMENTS_COLUMNS,
  buildMissingRequirementRows,
  buildMissingRequirementsSummary,
  buildPrintItemsFromLabels,
} from '@/utils/missingRequirementsDisplay.js'
import {
  applyReportFilterChange,
  applyReportGradeLevelChange,
  applyReportSchoolYearChange,
  buildMissingRequirementsParams,
  createMissingRequirementsFilters,
} from '@/utils/missingRequirementsSearch.js'
import { findOptionLabel } from '@/utils/reportDisplay.js'
import { pickDefaultSchoolYearId } from '@/utils/sectionSearch.js'

const REPORT_TITLE = 'Missing requirements'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No students with missing requirements for these filters.'
const ACTIVE_TYPE_PARAMS = Object.freeze({ status: 'active' })
const LOAD_FAILED_MESSAGE = 'Could not load the missing requirements report.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the filter options.'
const YEAR_OPTIONS_FAILED_MESSAGE = 'Could not load the terms and sections of this school year.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const filters = ref(createMissingRequirementsFilters())
const report = ref(null)
const schoolYears = ref([])
const gradeLevels = ref([])
const terms = ref([])
const yearSections = ref([])
const requirementTypes = ref([])
const activeTerm = ref(null)
const areOptionsLoaded = ref(false)
const isLoading = ref(false)
let reportRequestId = 0
let yearRequestId = 0
let hasInitStarted = false

const toast = useToast()
const schoolYearStore = useSchoolYearStore()

const reportRows = computed(() => buildMissingRequirementRows(report.value))
const summaryText = computed(() => buildMissingRequirementsSummary(reportRows.value))
const sectionOptions = computed(() =>
  listGradeLevelSections(yearSections.value, filters.value.gradeLevelId).map((section) => ({
    id: section.id,
    // seat counts are not loaded here, so the label carries no seats suffix
    label: buildSectionOptionLabel({ ...section, enrolled_count: null }, ''),
  })),
)
// the server echoes the resolved filters (an omitted term falls back to the active term)
const printItems = computed(() => {
  const resolvedFilters = report.value?.filters ?? {}
  return buildPrintItemsFromLabels({
    schoolYear: findOptionLabel(schoolYears.value, resolvedFilters.school_year_id),
    term: terms.value.find((term) => term.id === resolvedFilters.term_id)?.label ?? '',
    gradeLevel: findOptionLabel(gradeLevels.value, resolvedFilters.grade_level_id),
    section: findOptionLabel(yearSections.value, resolvedFilters.section_id),
    requirementType: findOptionLabel(requirementTypes.value, resolvedFilters.requirement_type_id),
  })
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadReport() {
  const requestId = ++reportRequestId
  isLoading.value = true
  try {
    const reportResponse = await fetchMissingRequirements(buildMissingRequirementsParams(filters.value))
    if (requestId !== reportRequestId) return
    report.value = reportResponse?.missing_requirements ?? null
  } catch (error) {
    if (requestId !== reportRequestId) return
    report.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === reportRequestId) isLoading.value = false
  }
}

async function loadOptions() {
  try {
    const [schoolYearResponse, gradeLevelResponse, activeTermResponse, typeResponse] = await Promise.all([
      fetchSchoolYears(),
      fetchGradeLevels(),
      fetchActiveTerm(),
      fetchAllRequirementTypes(ACTIVE_TYPE_PARAMS),
    ])
    schoolYears.value = schoolYearResponse?.school_years ?? []
    gradeLevels.value = gradeLevelResponse?.grade_levels ?? []
    activeTerm.value = activeTermResponse?.term ?? null
    requirementTypes.value = typeResponse?.requirement_types ?? []
    areOptionsLoaded.value = true
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

async function loadYearOptions() {
  const schoolYearId = Number(filters.value.schoolYearId)
  if (!Number.isInteger(schoolYearId) || schoolYearId <= 0) return loadReport()
  const requestId = ++yearRequestId
  try {
    const [termResponse, sectionResponse] = await Promise.all([
      fetchTerms(schoolYearId),
      fetchAllSections({ school_year_id: schoolYearId }),
    ])
    if (requestId !== yearRequestId) return
    terms.value = termResponse?.terms ?? []
    yearSections.value = sectionResponse?.sections ?? []
  } catch (error) {
    if (requestId !== yearRequestId) return
    terms.value = []
    yearSections.value = []
    toastRequestError(error, YEAR_OPTIONS_FAILED_MESSAGE)
  }
  const defaultTermId = pickDefaultTermId(terms.value, activeTerm.value)
  filters.value = applyReportFilterChange(filters.value, { key: 'termId', value: defaultTermId })
  loadReport()
}

function initFilters() {
  // MainTopBar mounts first and starts the active-year load, so "not loading" means the store holds the answer
  if (hasInitStarted || !areOptionsLoaded.value || schoolYearStore.isActiveSchoolYearLoading) return
  hasInitStarted = true
  const defaultSchoolYearId = pickDefaultSchoolYearId(schoolYears.value, schoolYearStore.activeSchoolYear)
  filters.value = applyReportSchoolYearChange(filters.value, defaultSchoolYearId)
  loadYearOptions()
}

function changeSchoolYear(nextSchoolYearId) {
  filters.value = applyReportSchoolYearChange(filters.value, nextSchoolYearId)
  loadYearOptions()
}

function changeGradeLevel(nextGradeLevelId) {
  filters.value = applyReportGradeLevelChange(filters.value, nextGradeLevelId)
  loadReport()
}

function changeFilter(filterChange) {
  filters.value = applyReportFilterChange(filters.value, filterChange)
  loadReport()
}

function printReport() {
  window.print()
}

watch([areOptionsLoaded, () => schoolYearStore.isActiveSchoolYearLoading], initFilters)
onMounted(loadOptions)
</script>

<template>
  <section class="print-page-statement rounded-lg border border-line bg-surface print:border-0">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 print:hidden">
      <h2 class="text-sm font-bold text-ink">{{ REPORT_TITLE }}</h2>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isLoading" @click="printReport">
        <Printer :size="16" aria-hidden="true" />
        Print
      </button>
    </div>
    <MissingRequirementsFilterBar
      :filters="filters"
      :school-years="schoolYears"
      :terms="terms"
      :grade-levels="gradeLevels"
      :sections="sectionOptions"
      :requirement-types="requirementTypes"
      :is-disabled="isLoading"
      @change-school-year="changeSchoolYear"
      @change-grade-level="changeGradeLevel"
      @change-filter="changeFilter"
    />
    <ReportPrintHeader :title="REPORT_TITLE" :items="printItems" />
    <p class="border-b border-line px-4 py-2.5 text-sm font-semibold text-ink" role="status">{{ summaryText }}</p>
    <DataTable
      :columns="MISSING_REQUIREMENTS_COLUMNS"
      :rows="reportRows"
      :row-key="ROW_KEY"
      :empty-text="EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template v-for="column in MISSING_REQUIREMENTS_COLUMNS" :key="column.key" #[`cell-${column.key}`]="{ row }">
        {{ row[MISSING_REQUIREMENTS_CELL_FIELDS[column.key]] }}
      </template>
    </DataTable>
  </section>
</template>
