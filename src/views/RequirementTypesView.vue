<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import RequirementTypeFilterBar from '@/components/RequirementTypeFilterBar.vue'
import RequirementTypeRowActions from '@/components/RequirementTypeRowActions.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import RequirementTypeFormModalView from '@/views/RequirementTypeFormModalView.vue'
import { fetchGradeLevels } from '@/services/gradeLevelService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deactivateRequirementType,
  deleteRequirementType,
  fetchRequirementTypes,
  reactivateRequirementType,
} from '@/services/requirementTypeService.js'
import {
  REQUIREMENT_TYPE_COLUMNS,
  buildRequirementTypeDeactivateMessage,
  buildRequirementTypeDeleteMessage,
  buildRequirementTypeReactivateMessage,
  formatAppliesTo,
  formatRequirementGradeLevels,
  getActiveChip,
  getRequiredChip,
} from '@/utils/requirementTypeDisplay.js'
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

const REQUIREMENT_TYPE_ROW_KEY = 'id'
const EMPTY_TEXT = 'No requirement types yet.'
const NO_MATCH_TEXT = 'No requirement types match the search or filters.'
const DEACTIVATE_TITLE = 'Deactivate requirement type'
const REACTIVATE_TITLE = 'Reactivate requirement type'
const DEACTIVATE_CONFIRM_LABEL = 'Deactivate'
const REACTIVATE_CONFIRM_LABEL = 'Reactivate'
const DELETE_TITLE = 'Delete requirement type'
const DELETE_CONFIRM_LABEL = 'Delete'
const SEARCH_DEBOUNCE_MS = 300
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load requirement types.'
const GRADE_LEVELS_FAILED_MESSAGE = 'Could not load grade levels.'
const DEACTIVATE_SUCCESS_MESSAGE = 'Requirement type deactivated.'
const REACTIVATE_SUCCESS_MESSAGE = 'Requirement type reactivated.'
const STATUS_FAILED_MESSAGE = 'Could not change the requirement type status.'
const DELETE_SUCCESS_MESSAGE = 'Requirement type deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the requirement type.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const requirementTypes = ref([])
const gradeLevels = ref([])
const pageMeta = ref(createEmptyPageMeta())
const filters = ref(createRequirementTypeFilters())
const searchInput = ref('')
const isListLoading = ref(false)
const isFormOpen = ref(false)
const editingType = ref(null)
const statusChangeType = ref(null)
const isChangingStatus = ref(false)
const deletingType = ref(null)
const isDeleting = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const isStatusConfirmOpen = computed(() => statusChangeType.value !== null)
const isDeactivating = computed(() => statusChangeType.value?.is_active === true)
const statusTitle = computed(() => (isDeactivating.value ? DEACTIVATE_TITLE : REACTIVATE_TITLE))
const statusConfirmLabel = computed(() => (isDeactivating.value ? DEACTIVATE_CONFIRM_LABEL : REACTIVATE_CONFIRM_LABEL))
const statusMessage = computed(() => {
  if (isDeactivating.value) return buildRequirementTypeDeactivateMessage(statusChangeType.value)
  return buildRequirementTypeReactivateMessage(statusChangeType.value)
})
const isDeleteConfirmOpen = computed(() => deletingType.value !== null)
const deleteMessage = computed(() => buildRequirementTypeDeleteMessage(deletingType.value))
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

async function loadRequirementTypes() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchRequirementTypes(buildRequirementTypeListParams(filters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      filters.value = applyPageChange(filters.value, listResponse.meta.last_page)
      loadRequirementTypes()
      return
    }
    requirementTypes.value = listResponse?.requirement_types ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === filters.value.search) return
  filters.value = applySearchChange(filters.value, searchInput.value)
  loadRequirementTypes()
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
  loadRequirementTypes()
}

function changePage(nextPage) {
  filters.value = applyPageChange(filters.value, nextPage)
  loadRequirementTypes()
}

function openCreateForm() {
  editingType.value = null
  isFormOpen.value = true
}

function openEditForm(requirementType) {
  editingType.value = requirementType
  isFormOpen.value = true
}

function closeForm() {
  isFormOpen.value = false
}

function handleSaved() {
  const wasCreating = editingType.value === null
  isFormOpen.value = false
  if (wasCreating) filters.value = applyPageChange(filters.value, FIRST_PAGE)
  loadRequirementTypes()
}

function requestStatusChange(requirementType) {
  statusChangeType.value = requirementType
}

function cancelStatusChange() {
  if (isChangingStatus.value) return
  statusChangeType.value = null
}

function submitStatusChange(requirementType) {
  if (requirementType.is_active) return deactivateRequirementType(requirementType.id)
  return reactivateRequirementType(requirementType.id)
}

async function confirmStatusChange() {
  if (isChangingStatus.value || !statusChangeType.value) return
  const wasDeactivating = isDeactivating.value
  isChangingStatus.value = true
  try {
    await submitStatusChange(statusChangeType.value)
    toast.success(wasDeactivating ? DEACTIVATE_SUCCESS_MESSAGE : REACTIVATE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, STATUS_FAILED_MESSAGE)
  } finally {
    isChangingStatus.value = false
    statusChangeType.value = null
    loadRequirementTypes()
  }
}

function requestDelete(requirementType) {
  deletingType.value = requirementType
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingType.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingType.value) return
  isDeleting.value = true
  try {
    await deleteRequirementType(deletingType.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingType.value = null
    loadRequirementTypes()
  }
}

async function loadGradeLevels() {
  try {
    const gradeLevelResponse = await fetchGradeLevels()
    gradeLevels.value = gradeLevelResponse?.grade_levels ?? []
  } catch (error) {
    toastRequestError(error, GRADE_LEVELS_FAILED_MESSAGE)
  }
}

onMounted(() => {
  loadGradeLevels()
  loadRequirementTypes()
})
onBeforeUnmount(cancelPendingSearch)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Requirement types</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        Add type
      </button>
    </div>
    <RequirementTypeFilterBar
      :search="searchInput"
      :status="filters.status"
      @update:search="updateSearchInput"
      @update:status="changeStatus"
    />
    <DataTable
      :columns="REQUIREMENT_TYPE_COLUMNS"
      :rows="requirementTypes"
      :row-key="REQUIREMENT_TYPE_ROW_KEY"
      :empty-text="emptyText"
      :is-loading="isListLoading"
    >
      <template #cell-display_order="{ value }">
        <span class="tabular-nums">{{ value }}</span>
      </template>
      <template #cell-code="{ value }">
        <span class="whitespace-nowrap font-mono text-xs">{{ value }}</span>
      </template>
      <template #cell-name="{ row }">
        <span class="block max-w-60 truncate font-semibold" :title="row.name">{{ row.name }}</span>
      </template>
      <template #cell-applies_to="{ value }">{{ formatAppliesTo(value) }}</template>
      <template #cell-grade_levels="{ row }">
        <span class="block max-w-60 truncate" :title="formatRequirementGradeLevels(row)">
          {{ formatRequirementGradeLevels(row) }}
        </span>
      </template>
      <template #cell-is_required="{ value }">
        <span :class="[CHIP_CLASS, getRequiredChip(value).colorClass]">{{ getRequiredChip(value).label }}</span>
      </template>
      <template #cell-is_active="{ value }">
        <span :class="[CHIP_CLASS, getActiveChip(value).colorClass]">{{ getActiveChip(value).label }}</span>
      </template>
      <template #actions="{ row }">
        <RequirementTypeRowActions
          :requirement-type="row"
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

  <RequirementTypeFormModalView
    :is-open="isFormOpen"
    :requirement-type="editingType"
    :grade-levels="gradeLevels"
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
