<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import ChangeRequestModalView from '@/views/ChangeRequestModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchChangeRequests } from '@/services/employeeChangeRequestService.js'
import {
  CHANGE_REQUEST_COLUMNS,
  CHANGE_REQUEST_STATUS_OPTIONS,
  buildChangeRequestRows,
} from '@/utils/changeRequestDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'

const SECTION_TITLE = 'Change requests'
const STATUS_LABEL = 'Status'
const STATUS_SELECT_ID = 'change-request-status'
const ALL_STATUSES_LABEL = 'All statuses'
const DEFAULT_STATUS = 'pending'
const REVIEW_LABEL = 'Review'
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No change requests match this filter.'
const LOAD_FAILED_MESSAGE = 'Could not load the change requests.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const INPUT_CLASS =
  'rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const changeRequests = ref([])
const status = ref(DEFAULT_STATUS)
const page = ref(FIRST_PAGE)
const pageMeta = ref(createEmptyPageMeta())
const isLoading = ref(false)
const reviewingId = ref(null)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildChangeRequestRows(changeRequests.value))
const isReviewOpen = computed(() => reviewingId.value !== null)

function toastRequestError(error, fallbackMessage) {
  const errorStatus = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (errorStatus === HTTP_UNAUTHORIZED || errorStatus === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function buildListParams() {
  const listParams = { page: page.value }
  if (status.value !== '') listParams.status = status.value
  return listParams
}

async function loadChangeRequests() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchChangeRequests(buildListParams())
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      page.value = listResponse.meta.last_page
      loadChangeRequests()
      return
    }
    changeRequests.value = listResponse?.change_requests ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changeStatus(nextStatus) {
  status.value = nextStatus
  page.value = FIRST_PAGE
  loadChangeRequests()
}

function changePage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  page.value = nextPage
  loadChangeRequests()
}

onMounted(loadChangeRequests)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <div class="flex items-center gap-2">
        <label :for="STATUS_SELECT_ID" class="text-sm font-semibold text-ink">{{ STATUS_LABEL }}</label>
        <select :id="STATUS_SELECT_ID" :value="status" :class="INPUT_CLASS" :disabled="isLoading" @change="changeStatus($event.target.value)">
          <option value="">{{ ALL_STATUSES_LABEL }}</option>
          <option v-for="statusOption in CHANGE_REQUEST_STATUS_OPTIONS" :key="statusOption.value" :value="statusOption.value">
            {{ statusOption.label }}
          </option>
        </select>
      </div>
    </div>
    <DataTable :columns="CHANGE_REQUEST_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-employee="{ row }">
        <span class="block font-semibold">{{ row.employee }}</span>
        <span class="block font-mono text-xs text-ink-muted">{{ row.employeeNo }}</span>
      </template>
      <template #cell-filed="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-ink"
            :aria-label="`Review the change request of ${row.employee}`"
            @click="reviewingId = row.id"
          >
            {{ REVIEW_LABEL }}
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
      :is-disabled="isLoading"
      @change-page="changePage"
    />
  </section>

  <ChangeRequestModalView :is-open="isReviewOpen" :change-request-id="reviewingId" @close="reviewingId = null" @changed="loadChangeRequests" />
</template>
