<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrCatalogFilterBar from '@/components/HrCatalogFilterBar.vue'
import WorkScheduleRowActions from '@/components/WorkScheduleRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import WorkScheduleFormModalView from '@/views/WorkScheduleFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deactivateWorkSchedule,
  deleteWorkSchedule,
  fetchWorkSchedules,
  reactivateWorkSchedule,
} from '@/services/workScheduleService.js'
import { buildCatalogDeactivateMessage, buildCatalogReactivateMessage } from '@/utils/hrCatalogDisplay.js'
import { buildPayScheduleListParams } from '@/utils/payScheduleForm.js'
import { getActiveChip } from '@/utils/requirementTypeDisplay.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'
import {
  DEFAULT_CHIP,
  WORK_SCHEDULE_COLUMNS,
  buildScheduleDayLines,
  buildWorkScheduleDeleteMessage,
  formatMinutesLabel,
  formatRestDays,
} from '@/utils/workScheduleDisplay.js'

const ROW_KEY = 'id'
const FILTER_ID_PREFIX = 'work-schedule'
const SEARCH_PLACEHOLDER = 'Type a schedule name'
const SECTION_TITLE = 'Work schedules'
const ADD_LABEL = 'Add work schedule'
const EMPTY_TEXT = 'No work schedules yet.'
const NO_MATCH_TEXT = 'No work schedules match the search or filters.'
const DEACTIVATE_TITLE = 'Deactivate work schedule'
const REACTIVATE_TITLE = 'Reactivate work schedule'
const DEACTIVATE_CONFIRM_LABEL = 'Deactivate'
const REACTIVATE_CONFIRM_LABEL = 'Reactivate'
const DELETE_TITLE = 'Delete work schedule'
const DELETE_CONFIRM_LABEL = 'Delete'
const SEARCH_DEBOUNCE_MS = 300
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load work schedules.'
const DEACTIVATE_SUCCESS_MESSAGE = 'Work schedule deactivated.'
const REACTIVATE_SUCCESS_MESSAGE = 'Work schedule reactivated.'
const STATUS_FAILED_MESSAGE = 'Could not change the work schedule status.'
const DELETE_SUCCESS_MESSAGE = 'Work schedule deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the work schedule.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const schedules = ref([])
const filters = ref({ search: '', status: '' })
const searchInput = ref('')
const isListLoading = ref(false)
const isFormOpen = ref(false)
const editingRecord = ref(null)
const statusChangeRecord = ref(null)
const isChangingStatus = ref(false)
const deletingRecord = ref(null)
const isDeleting = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const isStatusConfirmOpen = computed(() => statusChangeRecord.value !== null)
const isDeactivating = computed(() => statusChangeRecord.value?.is_active === true)
const statusTitle = computed(() => (isDeactivating.value ? DEACTIVATE_TITLE : REACTIVATE_TITLE))
const statusConfirmLabel = computed(() => (isDeactivating.value ? DEACTIVATE_CONFIRM_LABEL : REACTIVATE_CONFIRM_LABEL))
const statusMessage = computed(() => {
  if (statusChangeRecord.value === null) return ''
  const recordLabel = statusChangeRecord.value.name
  return isDeactivating.value ? buildCatalogDeactivateMessage(recordLabel) : buildCatalogReactivateMessage(recordLabel)
})
const isDeleteConfirmOpen = computed(() => deletingRecord.value !== null)
const deleteMessage = computed(() => (deletingRecord.value === null ? '' : buildWorkScheduleDeleteMessage(deletingRecord.value)))
const emptyText = computed(() => (filters.value.search !== '' || filters.value.status !== '' ? NO_MATCH_TEXT : EMPTY_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadSchedules() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchWorkSchedules(buildPayScheduleListParams(filters.value))
    if (requestId !== listRequestId) return
    schedules.value = listResponse?.work_schedules ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === filters.value.search) return
  filters.value = { ...filters.value, search: normalizeSearchText(searchInput.value) }
  loadSchedules()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changeStatus(nextStatus) {
  filters.value = { ...filters.value, status: nextStatus }
  loadSchedules()
}

function openCreateForm() {
  editingRecord.value = null
  isFormOpen.value = true
}

function openEditForm(record) {
  editingRecord.value = record
  isFormOpen.value = true
}

function handleSaved() {
  isFormOpen.value = false
  loadSchedules()
}

function cancelStatusChange() {
  if (isChangingStatus.value) return
  statusChangeRecord.value = null
}

function submitStatusChange(record) {
  if (record.is_active) return deactivateWorkSchedule(record.id)
  return reactivateWorkSchedule(record.id)
}

async function confirmStatusChange() {
  if (isChangingStatus.value || !statusChangeRecord.value) return
  const wasDeactivating = isDeactivating.value
  isChangingStatus.value = true
  try {
    await submitStatusChange(statusChangeRecord.value)
    toast.success(wasDeactivating ? DEACTIVATE_SUCCESS_MESSAGE : REACTIVATE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, STATUS_FAILED_MESSAGE)
  } finally {
    isChangingStatus.value = false
    statusChangeRecord.value = null
    loadSchedules()
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingRecord.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingRecord.value) return
  isDeleting.value = true
  try {
    await deleteWorkSchedule(deletingRecord.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingRecord.value = null
    loadSchedules()
  }
}

onMounted(loadSchedules)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ SECTION_TITLE }}</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <HrCatalogFilterBar
      :search="searchInput"
      :status="filters.status"
      :id-prefix="FILTER_ID_PREFIX"
      :search-placeholder="SEARCH_PLACEHOLDER"
      @update:search="updateSearchInput"
      @update:status="changeStatus"
    />
    <DataTable :columns="WORK_SCHEDULE_COLUMNS" :rows="schedules" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isListLoading">
      <template #cell-name="{ row }">
        <span class="font-semibold">{{ row.name }}</span>
        <span v-if="row.is_default" :class="[CHIP_CLASS, DEFAULT_CHIP.colorClass]" class="ml-2">{{ DEFAULT_CHIP.label }}</span>
      </template>
      <template #cell-days="{ row }">
        <span v-for="dayLine in buildScheduleDayLines(row)" :key="dayLine" class="block text-xs tabular-nums">{{ dayLine }}</span>
      </template>
      <template #cell-rest_days="{ row }"><span class="text-xs">{{ formatRestDays(row) }}</span></template>
      <template #cell-break="{ row }"><span class="tabular-nums">{{ formatMinutesLabel(row.break_minutes) }}</span></template>
      <template #cell-grace="{ row }"><span class="tabular-nums">{{ formatMinutesLabel(row.grace_minutes) }}</span></template>
      <template #cell-is_active="{ value }">
        <span :class="[CHIP_CLASS, getActiveChip(value).colorClass]">{{ getActiveChip(value).label }}</span>
      </template>
      <template #actions="{ row }">
        <WorkScheduleRowActions
          :schedule="row"
          @edit="openEditForm(row)"
          @deactivate="statusChangeRecord = row"
          @reactivate="statusChangeRecord = row"
          @delete="deletingRecord = row"
        />
      </template>
    </DataTable>
  </section>

  <WorkScheduleFormModalView :is-open="isFormOpen" :record="editingRecord" @close="isFormOpen = false" @saved="handleSaved" />

  <ConfirmDialog
    :is-open="isStatusConfirmOpen"
    :title="statusTitle"
    :message="statusMessage"
    :confirm-label="statusConfirmLabel"
    :is-destructive="isDeactivating"
    :is-loading="isChangingStatus"
    @confirm="confirmStatusChange"
    @cancel="cancelStatusChange"
  />

  <ConfirmDialog
    :is-open="isDeleteConfirmOpen"
    :title="DELETE_TITLE"
    :message="deleteMessage"
    :confirm-label="DELETE_CONFIRM_LABEL"
    is-destructive
    :is-loading="isDeleting"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
