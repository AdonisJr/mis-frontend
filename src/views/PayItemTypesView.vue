<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import PayItemTypeFilterBar from '@/components/PayItemTypeFilterBar.vue'
import PayItemTypeRowActions from '@/components/PayItemTypeRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import PayItemTypeFormModalView from '@/views/PayItemTypeFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { deletePayItemType, fetchPayItemTypes } from '@/services/payItemTypeService.js'
import {
  PAY_ITEM_TYPE_COLUMNS,
  SYSTEM_CHIP,
  buildPayItemTypeDeleteMessage,
  buildPayItemTypeListParams,
  formatAccountLabel,
  formatContributionBases,
  getKindLabel,
  getTaxableLabel,
} from '@/utils/payItemTypeDisplay.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'

const ROW_KEY = 'id'
const FILTER_ID_PREFIX = 'pay-item-type'
const SECTION_TITLE = 'Pay item types'
const ADD_LABEL = 'Add pay item type'
const EMPTY_TEXT = 'No pay item types yet.'
const NO_MATCH_TEXT = 'No pay item types match the search or filters.'
const DELETE_TITLE = 'Delete pay item type'
const DELETE_CONFIRM_LABEL = 'Delete'
const YES_TEXT = 'Yes'
const NO_TEXT = 'No'
const SEARCH_DEBOUNCE_MS = 300
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load pay item types.'
const DELETE_SUCCESS_MESSAGE = 'Pay item type deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the pay item type.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const payItemTypes = ref([])
const filters = ref({ search: '', kind: '' })
const searchInput = ref('')
const isListLoading = ref(false)
const isFormOpen = ref(false)
const editingRecord = ref(null)
const deletingRecord = ref(null)
const isDeleting = ref(false)
let listRequestId = 0
let searchDebounceTimer = null

const toast = useToast()

const isDeleteConfirmOpen = computed(() => deletingRecord.value !== null)
const deleteMessage = computed(() => (deletingRecord.value === null ? '' : buildPayItemTypeDeleteMessage(deletingRecord.value)))
const emptyText = computed(() => (filters.value.search !== '' || filters.value.kind !== '' ? NO_MATCH_TEXT : EMPTY_TEXT))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function formatFlag(isFlagged) {
  return isFlagged === true ? YES_TEXT : NO_TEXT
}

async function loadPayItemTypes() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchPayItemTypes(buildPayItemTypeListParams(filters.value))
    if (requestId !== listRequestId) return
    payItemTypes.value = listResponse?.pay_item_types ?? []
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
  loadPayItemTypes()
}

function updateSearchInput(nextSearch) {
  searchInput.value = nextSearch
  clearTimeout(searchDebounceTimer)
  searchDebounceTimer = setTimeout(applySearch, SEARCH_DEBOUNCE_MS)
}

function changeKind(nextKind) {
  filters.value = { ...filters.value, kind: nextKind }
  loadPayItemTypes()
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
  loadPayItemTypes()
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingRecord.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingRecord.value) return
  isDeleting.value = true
  try {
    await deletePayItemType(deletingRecord.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingRecord.value = null
    loadPayItemTypes()
  }
}

onMounted(loadPayItemTypes)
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
    <PayItemTypeFilterBar
      :search="searchInput"
      :kind="filters.kind"
      :id-prefix="FILTER_ID_PREFIX"
      @update:search="updateSearchInput"
      @update:kind="changeKind"
    />
    <DataTable :columns="PAY_ITEM_TYPE_COLUMNS" :rows="payItemTypes" :row-key="ROW_KEY" :empty-text="emptyText" :is-loading="isListLoading">
      <template #cell-code="{ row }">
        <span class="whitespace-nowrap font-mono text-xs">{{ row.code }}</span>
        <span v-if="row.is_system" :class="[CHIP_CLASS, SYSTEM_CHIP.colorClass]" class="ml-2">{{ SYSTEM_CHIP.label }}</span>
      </template>
      <template #cell-name="{ row }"><span class="font-semibold">{{ row.name }}</span></template>
      <template #cell-kind="{ row }">{{ getKindLabel(row.kind) }}</template>
      <template #cell-taxable="{ row }">{{ getTaxableLabel(row.taxable) }}</template>
      <template #cell-thirteenth="{ row }">{{ formatFlag(row.is_thirteenth_month_basic) }}</template>
      <template #cell-bases="{ row }"><span class="text-xs">{{ formatContributionBases(row) }}</span></template>
      <template #cell-account="{ row }"><span class="text-xs">{{ formatAccountLabel(row.account) }}</span></template>
      <template #actions="{ row }">
        <PayItemTypeRowActions :pay-item-type="row" @edit="openEditForm(row)" @delete="deletingRecord = row" />
      </template>
    </DataTable>
  </section>

  <PayItemTypeFormModalView :is-open="isFormOpen" :record="editingRecord" @close="isFormOpen = false" @saved="handleSaved" />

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
