<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import TablePagination from '@/components/TablePagination.vue'
import OvertimeRequestFormModalView from '@/views/OvertimeRequestFormModalView.vue'
import TimeCorrectionFormModalView from '@/views/TimeCorrectionFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchMyOvertimeRequests, fetchMyTimeCorrections } from '@/services/meService.js'
import { OWN_CORRECTION_COLUMNS, OWN_OVERTIME_COLUMNS } from '@/utils/selfServiceDisplay.js'
import { buildSelfEmployeeOptions } from '@/utils/selfServiceForm.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'
import {
  REQUEST_KIND_CORRECTION,
  REQUEST_KIND_OVERTIME,
  buildCorrectionRows,
  buildOvertimeRows,
} from '@/utils/timekeepingRequestDisplay.js'

const KIND_CONFIG = Object.freeze({
  [REQUEST_KIND_CORRECTION]: Object.freeze({
    title: 'My corrections',
    addLabel: 'File correction',
    emptyText: 'No corrections yet.',
    listKey: 'time_corrections',
    columns: OWN_CORRECTION_COLUMNS,
    fetch: fetchMyTimeCorrections,
    buildRows: buildCorrectionRows,
  }),
  [REQUEST_KIND_OVERTIME]: Object.freeze({
    title: 'My overtime requests',
    addLabel: 'File overtime',
    emptyText: 'No overtime requests yet.',
    listKey: 'overtime_requests',
    columns: OWN_OVERTIME_COLUMNS,
    fetch: fetchMyOvertimeRequests,
    buildRows: buildOvertimeRows,
  }),
})
const ROW_KEY = 'key'
const LOAD_FAILED_MESSAGE = 'Could not load your requests.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const props = defineProps({
  kind: { type: String, required: true },
  profile: { type: Object, required: true },
})

const requests = ref([])
const page = ref(FIRST_PAGE)
const pageMeta = ref(createEmptyPageMeta())
const isLoading = ref(false)
const isFormOpen = ref(false)
let listRequestId = 0

const toast = useToast()

const kindConfig = computed(() => KIND_CONFIG[props.kind] ?? KIND_CONFIG[REQUEST_KIND_CORRECTION])
const isOvertime = computed(() => props.kind === REQUEST_KIND_OVERTIME)
const rows = computed(() => kindConfig.value.buildRows(requests.value))
const employeeOptions = computed(() => buildSelfEmployeeOptions(props.profile))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRequests() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await kindConfig.value.fetch({ page: page.value })
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      page.value = listResponse.meta.last_page
      loadRequests()
      return
    }
    requests.value = listResponse?.[kindConfig.value.listKey] ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function changePage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  page.value = nextPage
  loadRequests()
}

function handleSaved() {
  isFormOpen.value = false
  page.value = FIRST_PAGE
  loadRequests()
}

onMounted(loadRequests)
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ kindConfig.title }}</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isFormOpen = true">
        <Plus :size="16" aria-hidden="true" />
        {{ kindConfig.addLabel }}
      </button>
    </div>
    <DataTable :columns="kindConfig.columns" :rows="rows" :row-key="ROW_KEY" :empty-text="kindConfig.emptyText" :is-loading="isLoading">
      <template #cell-date="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-times="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-hours="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
      <template #cell-reason="{ value }"><span class="block max-w-64 truncate" :title="value">{{ value }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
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

    <OvertimeRequestFormModalView
      v-if="isOvertime"
      :is-open="isFormOpen"
      is-self-service
      :employee-id="profile.id"
      :employee-options="employeeOptions"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />
    <TimeCorrectionFormModalView
      v-else
      :is-open="isFormOpen"
      is-self-service
      :employee-id="profile.id"
      :employee-options="employeeOptions"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />
  </div>
</template>
