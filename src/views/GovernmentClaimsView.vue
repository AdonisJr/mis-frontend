<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import GovernmentClaimFilterBar from '@/components/GovernmentClaimFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import GovernmentClaimFormModalView from '@/views/GovernmentClaimFormModalView.vue'
import { GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchGovernmentClaims, fetchGovernmentPrograms } from '@/services/governmentClaimService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchSchoolYears } from '@/services/schoolYearService.js'
import {
  GOVERNMENT_CLAIM_COLUMNS,
  buildClaimRows,
  listProgramOptions,
} from '@/utils/governmentClaimDisplay.js'
import {
  applyClaimProgramChange,
  applyClaimSchoolYearChange,
  applyClaimStatusChange,
  buildGovernmentClaimListParams,
  createGovernmentClaimFilters,
} from '@/utils/governmentClaimSearch.js'
import { applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'key'
const PANEL_TITLE = 'Government claims'
const NEW_CLAIM_LABEL = 'New claim'
const EMPTY_TEXT = 'No government claims match the filters.'
const LOAD_FAILED_MESSAGE = 'Could not load government claims.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the filter options.'
const CHIP_CLASS = 'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold'
const AMOUNT_CELL_CLASS = 'block text-right tabular-nums'
const LINK_CLASS =
  'rounded-md font-mono text-xs font-semibold tabular-nums text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const claims = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createGovernmentClaimFilters())
const schoolYears = ref([])
const programs = ref([])
const isListLoading = ref(false)
const isFormOpen = ref(false)
let listRequestId = 0

const toast = useToast()
const router = useRouter()

const claimRows = computed(() => buildClaimRows(claims.value))
const filterPrograms = computed(() => listProgramOptions(programs.value, false))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadClaims() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchGovernmentClaims(buildGovernmentClaimListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadClaims()
      return
    }
    claims.value = listResponse?.government_claims ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadOptions() {
  try {
    const [schoolYearResponse, programResponse] = await Promise.all([fetchSchoolYears(), fetchGovernmentPrograms()])
    schoolYears.value = schoolYearResponse?.school_years ?? []
    programs.value = programResponse?.government_programs ?? []
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function changeSchoolYear(nextSchoolYearId) {
  filters.value = applyClaimSchoolYearChange(filters.value, nextSchoolYearId)
  loadClaims()
}

function changeProgram(nextProgramId) {
  filters.value = applyClaimProgramChange(filters.value, nextProgramId)
  loadClaims()
}

function changeStatus(nextStatus) {
  filters.value = applyClaimStatusChange(filters.value, nextStatus)
  loadClaims()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadClaims()
}

function handleSaved(savedClaim) {
  isFormOpen.value = false
  if (!savedClaim) {
    loadClaims()
    return
  }
  router.push({ name: GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME, params: { claimId: savedClaim.id } })
}

onMounted(() => {
  loadOptions()
  loadClaims()
})
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
          <Plus :size="16" aria-hidden="true" />
          {{ NEW_CLAIM_LABEL }}
        </button>
      </div>
      <GovernmentClaimFilterBar
        :school-year-id="filters.schoolYearId"
        :program-id="filters.programId"
        :status="filters.status"
        :school-years="schoolYears"
        :programs="filterPrograms"
        @update:school-year-id="changeSchoolYear"
        @update:program-id="changeProgram"
        @update:status="changeStatus"
      />
      <DataTable
        :columns="GOVERNMENT_CLAIM_COLUMNS"
        :rows="claimRows"
        :row-key="ROW_KEY"
        :empty-text="EMPTY_TEXT"
        :is-loading="isListLoading"
      >
        <template #cell-claim_number="{ row }">
          <RouterLink
            :to="{ name: GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME, params: { claimId: row.claimId } }"
            :class="LINK_CLASS"
          >
            {{ row.number }}
          </RouterLink>
        </template>
        <template #cell-school_year="{ row }">{{ row.schoolYearName }}</template>
        <template #cell-program="{ row }">{{ row.programName }}</template>
        <template #cell-claim_date="{ row }">
          <span class="tabular-nums">{{ row.dateText }}</span>
        </template>
        <template #cell-line_count="{ row }">
          <span class="tabular-nums">{{ row.lineCount }}</span>
        </template>
        <template #cell-claimed_total="{ row }">
          <span :class="AMOUNT_CELL_CLASS">{{ row.claimedText }}</span>
        </template>
        <template #cell-open_total="{ row }">
          <span :class="AMOUNT_CELL_CLASS">{{ row.openText }}</span>
        </template>
        <template #cell-status="{ row }">
          <span v-if="row.chip" :class="[CHIP_CLASS, row.chip.colorClass]">{{ row.chip.label }}</span>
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

    <GovernmentClaimFormModalView
      :is-open="isFormOpen"
      :school-years="schoolYears"
      :programs="programs"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>
