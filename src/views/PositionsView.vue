<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrCatalogFilterBar from '@/components/HrCatalogFilterBar.vue'
import HrCatalogRowActions from '@/components/HrCatalogRowActions.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import PositionFormModalView from '@/views/PositionFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllDepartments } from '@/services/departmentService.js'
import {
  deactivatePosition,
  deletePosition,
  fetchPositions,
  reactivatePosition,
} from '@/services/positionService.js'
import {
  POSITION_COLUMNS,
  buildCatalogDeactivateMessage,
  buildCatalogDeleteMessage,
  buildCatalogReactivateMessage,
} from '@/utils/hrCatalogDisplay.js'
import { getActiveChip } from '@/utils/requirementTypeDisplay.js'
import {
  applyRequirementTypeStatusChange,
  buildRequirementTypeListParams,
  createRequirementTypeFilters,
} from '@/utils/requirementTypeSearch.js'
import {
  FIRST_PAGE,
  applyPageChange,
  applySearchChange,
  isPageBeyondLast,
  normalizeSearchText,
} from '@/utils/studentSearch.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const ROW_KEY = 'id'
const ACTIVE_STATUS = 'active'
const FILTER_ID_PREFIX = 'position'
const SEARCH_PLACEHOLDER = 'Type a title'
const SECTION_TITLE = 'Positions'
const ADD_LABEL = 'Add position'
const EMPTY_TEXT = 'No positions yet.'
const NO_MATCH_TEXT = 'No positions match the search or filters.'
const DEACTIVATE_TITLE = 'Deactivate position'
const REACTIVATE_TITLE = 'Reactivate position'
const DEACTIVATE_CONFIRM_LABEL = 'Deactivate'
const REACTIVATE_CONFIRM_LABEL = 'Reactivate'
const DELETE_TITLE = 'Delete position'
const DELETE_CONFIRM_LABEL = 'Delete'
const SEARCH_DEBOUNCE_MS = 300
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load positions.'
const DEPARTMENTS_FAILED_MESSAGE = 'Could not load the departments.'
const DEACTIVATE_SUCCESS_MESSAGE = 'Position deactivated.'
const REACTIVATE_SUCCESS_MESSAGE = 'Position reactivated.'
const STATUS_FAILED_MESSAGE = 'Could not change the position status.'
const DELETE_SUCCESS_MESSAGE = 'Position deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the position.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const positions = ref([])
const departmentOptions = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createRequirementTypeFilters())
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
  const recordLabel = statusChangeRecord.value.title
  if (isDeactivating.value) return buildCatalogDeactivateMessage(recordLabel)
  return buildCatalogReactivateMessage(recordLabel)
})
const isDeleteConfirmOpen = computed(() => deletingRecord.value !== null)
const deleteMessage = computed(() => {
  if (deletingRecord.value === null) return ''
  return buildCatalogDeleteMessage(deletingRecord.value.title)
})
const emptyText = computed(() => {
  const { search, status } = filters.value
  return search !== '' || status !== '' ? NO_MATCH_TEXT : EMPTY_TEXT
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPositions() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchPositions(buildRequirementTypeListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadPositions()
      return
    }
    positions.value = listResponse?.positions ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function loadDepartmentOptions() {
  try {
    const departmentResponse = await fetchAllDepartments({ status: ACTIVE_STATUS })
    const departmentList = departmentResponse?.departments ?? []
    departmentOptions.value = departmentList.map((department) => ({ value: String(department.id), label: department.name }))
  } catch (error) {
    toastRequestError(error, DEPARTMENTS_FAILED_MESSAGE)
  }
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === filters.value.search) return
  filters.value = applySearchChange(filters.value, searchInput.value)
  loadPositions()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function cancelPendingSearch() {
  clearTimeout(searchDebounceTimer)
}

function changeStatus(nextStatus) {
  filters.value = applyRequirementTypeStatusChange(filters.value, nextStatus)
  loadPositions()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadPositions()
}

function openCreateForm() {
  editingRecord.value = null
  isFormOpen.value = true
}

function openEditForm(record) {
  editingRecord.value = record
  isFormOpen.value = true
}

function closeForm() {
  isFormOpen.value = false
}

function handleSaved() {
  const wasCreating = editingRecord.value === null
  isFormOpen.value = false
  if (wasCreating) filters.value = applyPageChange(filters.value, FIRST_PAGE)
  loadPositions()
}

function requestStatusChange(record) {
  statusChangeRecord.value = record
}

function cancelStatusChange() {
  if (isChangingStatus.value) return
  statusChangeRecord.value = null
}

function submitStatusChange(record) {
  if (record.is_active) return deactivatePosition(record.id)
  return reactivatePosition(record.id)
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
    loadPositions()
  }
}

function requestDelete(record) {
  deletingRecord.value = record
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingRecord.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingRecord.value) return
  isDeleting.value = true
  try {
    await deletePosition(deletingRecord.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingRecord.value = null
    loadPositions()
  }
}

onMounted(() => {
  loadDepartmentOptions()
  loadPositions()
})
onBeforeUnmount(cancelPendingSearch)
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
    <DataTable
      :columns="POSITION_COLUMNS"
      :rows="positions"
      :row-key="ROW_KEY"
      :empty-text="emptyText"
      :is-loading="isListLoading"
    >
      <template #cell-title="{ row }">
        <span class="block max-w-60 truncate font-semibold" :title="row.title">{{ row.title }}</span>
      </template>
      <template #cell-department="{ row }">{{ row.department?.name ?? NO_VALUE_LABEL }}</template>
      <template #cell-is_active="{ value }">
        <span :class="[CHIP_CLASS, getActiveChip(value).colorClass]">{{ getActiveChip(value).label }}</span>
      </template>
      <template #actions="{ row }">
        <HrCatalogRowActions
          :record="row"
          :record-label="row.title"
          @edit="openEditForm(row)"
          @deactivate="requestStatusChange(row)"
          @reactivate="requestStatusChange(row)"
          @delete="requestDelete(row)"
        />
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

  <PositionFormModalView
    :is-open="isFormOpen"
    :record="editingRecord"
    :department-options="departmentOptions"
    @close="closeForm"
    @saved="handleSaved"
  />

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
