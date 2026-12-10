<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import PayeeFilterBar from '@/components/PayeeFilterBar.vue'
import PayeeRowActions from '@/components/PayeeRowActions.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { deactivatePayee, deletePayee, fetchPayees, reactivatePayee } from '@/services/payeeService.js'
import PayeeFormModalView from '@/views/PayeeFormModalView.vue'
import {
  PAYEE_COLUMNS,
  buildPayeeDeactivateMessage,
  buildPayeeDeleteMessage,
  buildPayeeReactivateMessage,
  buildPayeeRows,
} from '@/utils/payeeDisplay.js'
import {
  applyPayeeSearchChange,
  applyPayeeStatusChange,
  buildPayeeListParams,
  createPayeeFilters,
} from '@/utils/payeeSearch.js'
import { FIRST_PAGE, applyPageChange, isPageBeyondLast, normalizeSearchText } from '@/utils/studentSearch.js'

const PAYEE_ROW_KEY = 'key'
const EMPTY_TEXT = 'No payees match the filters.'
const DEACTIVATE_TITLE = 'Deactivate payee'
const REACTIVATE_TITLE = 'Reactivate payee'
const DEACTIVATE_CONFIRM_LABEL = 'Deactivate'
const REACTIVATE_CONFIRM_LABEL = 'Reactivate'
const DELETE_TITLE = 'Delete payee'
const DELETE_CONFIRM_LABEL = 'Delete'
const SEARCH_DEBOUNCE_MS = 300

const LOAD_FAILED_MESSAGE = 'Could not load payees.'
const DEACTIVATE_SUCCESS_MESSAGE = 'Payee deactivated.'
const REACTIVATE_SUCCESS_MESSAGE = 'Payee reactivated.'
const STATUS_FAILED_MESSAGE = 'Could not change the payee status.'
const DELETE_SUCCESS_MESSAGE = 'Payee deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the payee.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const payees = ref([])
const pageMeta = ref(createEmptyPageMeta())
const payeeFilters = ref(createPayeeFilters())
const searchInput = ref('')
const isListLoading = ref(false)
const isFormOpen = ref(false)
const editingPayee = ref(null)
const statusChangePayee = ref(null)
const isChangingStatus = ref(false)
const deletingPayee = ref(null)
const isDeleting = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const payeeRows = computed(() => buildPayeeRows(payees.value))
const isStatusConfirmOpen = computed(() => statusChangePayee.value !== null)
const isDeactivating = computed(() => statusChangePayee.value?.is_active === true)
const statusTitle = computed(() => (isDeactivating.value ? DEACTIVATE_TITLE : REACTIVATE_TITLE))
const statusConfirmLabel = computed(() => (isDeactivating.value ? DEACTIVATE_CONFIRM_LABEL : REACTIVATE_CONFIRM_LABEL))
const statusMessage = computed(() =>
  isDeactivating.value ? buildPayeeDeactivateMessage(statusChangePayee.value) : buildPayeeReactivateMessage(statusChangePayee.value),
)
const isDeleteConfirmOpen = computed(() => deletingPayee.value !== null)
const deleteMessage = computed(() => buildPayeeDeleteMessage(deletingPayee.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPayees() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchPayees(buildPayeeListParams(payeeFilters.value))
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      payeeFilters.value = applyPageChange(payeeFilters.value, listResponse.meta.last_page)
      loadPayees()
      return
    }
    payees.value = listResponse?.payees ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function applySearch() {
  if (normalizeSearchText(searchInput.value) === payeeFilters.value.search) return
  payeeFilters.value = applyPayeeSearchChange(payeeFilters.value, searchInput.value)
  loadPayees()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changeStatus(nextStatus) {
  payeeFilters.value = applyPayeeStatusChange(payeeFilters.value, nextStatus)
  loadPayees()
}

function changePage(nextPage) {
  payeeFilters.value = applyPageChange(payeeFilters.value, nextPage)
  loadPayees()
}

function openCreateForm() {
  editingPayee.value = null
  isFormOpen.value = true
}

function openEditForm(payee) {
  editingPayee.value = payee
  isFormOpen.value = true
}

function closeForm() {
  isFormOpen.value = false
}

function handleSaved() {
  const wasCreating = editingPayee.value === null
  isFormOpen.value = false
  if (wasCreating) payeeFilters.value = applyPageChange(payeeFilters.value, FIRST_PAGE)
  loadPayees()
}

function cancelStatusChange() {
  if (isChangingStatus.value) return
  statusChangePayee.value = null
}

function submitStatusChange(payee) {
  if (payee.is_active) return deactivatePayee(payee.id)
  return reactivatePayee(payee.id)
}

async function confirmStatusChange() {
  if (isChangingStatus.value || !statusChangePayee.value) return
  const wasDeactivating = isDeactivating.value
  isChangingStatus.value = true
  try {
    await submitStatusChange(statusChangePayee.value)
    toast.success(wasDeactivating ? DEACTIVATE_SUCCESS_MESSAGE : REACTIVATE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, STATUS_FAILED_MESSAGE)
  } finally {
    isChangingStatus.value = false
    statusChangePayee.value = null
    loadPayees()
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingPayee.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingPayee.value) return
  isDeleting.value = true
  try {
    await deletePayee(deletingPayee.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingPayee.value = null
    loadPayees()
  }
}

onMounted(loadPayees)
onBeforeUnmount(() => clearTimeout(searchDebounceTimer))
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Payees</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        Add payee
      </button>
    </div>
    <PayeeFilterBar
      :search="searchInput"
      :status="payeeFilters.status"
      @update:search="updateSearchInput"
      @update:status="changeStatus"
    />
    <DataTable :columns="PAYEE_COLUMNS" :rows="payeeRows" :row-key="PAYEE_ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isListLoading">
      <template #cell-name="{ row }">
        <span class="block max-w-64 truncate font-semibold" :title="row.name">{{ row.name }}</span>
      </template>
      <template #cell-tin="{ row }">
        <span class="whitespace-nowrap font-mono text-xs">{{ row.tinText }}</span>
      </template>
      <template #cell-default_expense_account="{ row }">{{ row.accountText }}</template>
      <template #cell-contact="{ row }">{{ row.contactText }}</template>
      <template #cell-is_active="{ row }">
        <span class="rounded-full px-2.5 py-0.5 text-xs font-bold" :class="row.statusChip.colorClass">
          {{ row.statusChip.label }}
        </span>
      </template>
      <template #actions="{ row }">
        <PayeeRowActions
          :payee-row="row"
          @edit="openEditForm(row.payee)"
          @deactivate="statusChangePayee = row.payee"
          @reactivate="statusChangePayee = row.payee"
          @delete="deletingPayee = row.payee"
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

  <PayeeFormModalView :is-open="isFormOpen" :payee="editingPayee" @close="closeForm" @saved="handleSaved" />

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
