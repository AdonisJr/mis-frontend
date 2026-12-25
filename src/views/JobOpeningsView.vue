<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import RecruitmentFilterBar from '@/components/RecruitmentFilterBar.vue'
import TablePagination from '@/components/TablePagination.vue'
import JobOpeningFormModalView from '@/views/JobOpeningFormModalView.vue'
import { JOB_OPENING_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchJobOpenings } from '@/services/recruitmentService.js'
import {
  JOB_OPENING_COLUMNS,
  OPENING_STATUS_OPTIONS,
  buildJobOpeningRows,
  getOpeningStatusChip,
} from '@/utils/jobOpeningDisplay.js'
import {
  applyFilterChange,
  buildOpeningListParams,
  createOpeningFilters,
} from '@/utils/recruitmentSearch.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No job openings yet.'
const NO_MATCH_TEXT = 'No job openings match the filter.'
const LOAD_FAILED_MESSAGE = 'Could not load the job openings.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const openings = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createOpeningFilters())
const isListLoading = ref(false)
const editingOpening = ref(null)
const isFormOpen = ref(false)
let listRequestId = 0

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOpenings() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchJobOpenings(buildOpeningListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadOpenings()
      return
    }
    openings.value = listResponse?.job_openings ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function changeStatus(nextStatus) {
  filters.value = applyFilterChange(filters.value, { status: nextStatus })
  loadOpenings()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadOpenings()
}

function openForm(opening) {
  editingOpening.value = opening
  isFormOpen.value = true
}

function findOpening(row) {
  return openings.value.find((opening) => opening.id === row.id) ?? null
}

function handleSaved() {
  isFormOpen.value = false
  filters.value = applyPageChange(filters.value, FIRST_PAGE)
  loadOpenings()
}

onMounted(loadOpenings)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Job openings</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" />
        Add opening
      </button>
    </div>
    <RecruitmentFilterBar
      :search="null"
      :filter-value="filters.status"
      :filter-options="OPENING_STATUS_OPTIONS"
      filter-label="Status"
      all-label="All statuses"
      id-prefix="job-openings"
      @update:filter-value="changeStatus"
    />
    <DataTable
      :columns="JOB_OPENING_COLUMNS"
      :rows="buildJobOpeningRows(openings)"
      :row-key="ROW_KEY"
      :empty-text="filters.status === '' ? EMPTY_TEXT : NO_MATCH_TEXT"
      :is-loading="isListLoading"
    >
      <template #cell-title="{ value }">
        <span class="block max-w-60 truncate font-semibold" :title="value">{{ value }}</span>
      </template>
      <template #cell-status="{ value }">
        <span :class="[CHIP_CLASS, getOpeningStatusChip(value).colorClass]">{{ getOpeningStatusChip(value).label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end gap-2">
          <RouterLink
            :to="{ name: JOB_OPENING_DETAIL_ROUTE_NAME, params: { openingId: String(row.id) } }"
            :class="SECONDARY_BUTTON_CLASS"
            :aria-label="`Open ${row.title}`"
          >
            Open
          </RouterLink>
          <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="`Edit ${row.title}`" @click="openForm(findOpening(row))">
            Edit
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
      :is-disabled="isListLoading"
      @change-page="changePage"
    />
  </section>

  <JobOpeningFormModalView :is-open="isFormOpen" :opening="editingOpening" @close="isFormOpen = false" @saved="handleSaved" />
</template>
