<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrCatalogFilterBar from '@/components/HrCatalogFilterBar.vue'
import LeaveTypeRowActions from '@/components/LeaveTypeRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import LeaveTypeFormModalView from '@/views/LeaveTypeFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deactivateLeaveType,
  deleteLeaveType,
  fetchLeaveTypes,
  reactivateLeaveType,
} from '@/services/leaveTypeService.js'
import { buildCatalogDeactivateMessage, buildCatalogReactivateMessage } from '@/utils/hrCatalogDisplay.js'
import { LEAVE_TYPE_COLUMNS, buildLeaveTypeDeleteMessage, buildLeaveTypeRows } from '@/utils/leaveTypeDisplay.js'
import { buildPayScheduleListParams } from '@/utils/payScheduleForm.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const FILTER_ID_PREFIX = 'leave-type'
const SEARCH_PLACEHOLDER = 'Type a code or name'
const SECTION_TITLE = 'Leave types'
const ADD_LABEL = 'Add leave type'
const EMPTY_TEXT = 'No leave types yet.'
const NO_MATCH_TEXT = 'No leave types match the search or filters.'
const DEACTIVATE_TITLE = 'Deactivate leave type'
const REACTIVATE_TITLE = 'Reactivate leave type'
const DEACTIVATE_CONFIRM_LABEL = 'Deactivate'
const REACTIVATE_CONFIRM_LABEL = 'Reactivate'
const DELETE_TITLE = 'Delete leave type'
const DELETE_CONFIRM_LABEL = 'Delete'
const SEARCH_DEBOUNCE_MS = 300
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the leave types.'
const DEACTIVATE_SUCCESS_MESSAGE = 'Leave type deactivated.'
const REACTIVATE_SUCCESS_MESSAGE = 'Leave type reactivated.'
const STATUS_FAILED_MESSAGE = 'Could not change the leave type status.'
const DELETE_SUCCESS_MESSAGE = 'Leave type deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the leave type.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const leaveTypes = ref([])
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

const rows = computed(() => buildLeaveTypeRows(leaveTypes.value))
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
const deleteMessage = computed(() => (deletingRecord.value === null ? '' : buildLeaveTypeDeleteMessage(deletingRecord.value)))
const emptyText = computed(() => (filters.value.search !== '' || filters.value.status !== '' ? NO_MATCH_TEXT : EMPTY_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadLeaveTypes() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchLeaveTypes(buildPayScheduleListParams(filters.value))
    if (requestId !== listRequestId) return
    leaveTypes.value = listResponse?.leave_types ?? []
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
  loadLeaveTypes()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changeStatus(nextStatus) {
  filters.value = { ...filters.value, status: nextStatus }
  loadLeaveTypes()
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
  loadLeaveTypes()
}

function cancelStatusChange() {
  if (isChangingStatus.value) return
  statusChangeRecord.value = null
}

function submitStatusChange(record) {
  if (record.is_active) return deactivateLeaveType(record.id)
  return reactivateLeaveType(record.id)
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
    loadLeaveTypes()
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
    await deleteLeaveType(deletingRecord.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingRecord.value = null
    loadLeaveTypes()
  }
}

onMounted(loadLeaveTypes)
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
    <DataTable :columns="LEAVE_TYPE_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isListLoading">
      <template #cell-code="{ row }">
        <span class="whitespace-nowrap font-mono text-xs">{{ row.code }}</span>
        <span v-if="row.statutoryChip" :class="[CHIP_CLASS, row.statutoryChip.colorClass]" class="ml-2">{{ row.statutoryChip.label }}</span>
      </template>
      <template #cell-name="{ row }"><span class="font-semibold">{{ row.name }}</span></template>
      <template #cell-paid="{ row }">
        <span :class="[CHIP_CLASS, row.paidChip.colorClass]">{{ row.paidChip.label }}</span>
      </template>
      <template #cell-eligibility="{ value }"><span class="text-xs">{{ value }}</span></template>
      <template #cell-accrual="{ value }"><span class="text-xs tabular-nums">{{ value }}</span></template>
      <template #cell-carry_over="{ value }"><span class="text-xs tabular-nums">{{ value }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.activeChip.colorClass]">{{ row.activeChip.label }}</span>
      </template>
      <template #actions="{ row }">
        <LeaveTypeRowActions
          :leave-type="row.leaveType"
          @edit="openEditForm(row.leaveType)"
          @deactivate="statusChangeRecord = row.leaveType"
          @reactivate="statusChangeRecord = row.leaveType"
          @delete="deletingRecord = row.leaveType"
        />
      </template>
    </DataTable>
  </section>

  <LeaveTypeFormModalView :is-open="isFormOpen" :record="editingRecord" @close="isFormOpen = false" @saved="handleSaved" />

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
