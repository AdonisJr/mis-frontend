<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import RecurringItemFormFields from '@/components/RecurringItemFormFields.vue'
import RecurringItemRowActions from '@/components/RecurringItemRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchEmployeePaySchedules } from '@/services/payScheduleService.js'
import { fetchPayItemTypes } from '@/services/payItemTypeService.js'
import {
  createRecurringItem,
  deleteRecurringItem,
  fetchRecurringItems,
  updateRecurringItem,
} from '@/services/employeeRecurringItemService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { buildPayItemTypeOptionLabel, listRecurringTypeOptions } from '@/utils/payItemTypeDisplay.js'
import { findAssignmentOn } from '@/utils/payPeriodDisplay.js'
import {
  CUTOFF_EVERY,
  CUT_OFF_OPTIONS,
  RECURRING_ITEM_COLUMNS,
  USED_IN_PAYROLL_CHIP,
  buildLockedItemNote,
  buildRecurringItemDeleteMessage,
  formatRecurringDates,
  getCutOffLabel,
  getRecurringItemChip,
  listCutOffOptions,
} from '@/utils/recurringItemDisplay.js'
import {
  buildFormFromRecurringItem,
  buildLockedItemPayload,
  buildRecurringItemPayload,
  createEmptyRecurringItemForm,
  findLockedItemErrors,
  findRecurringItemErrors,
} from '@/utils/recurringItemForm.js'

const FORM_ID = 'recurring-item-form'
const PANEL_TITLE = 'Recurring items'
const ADD_LABEL = 'Add recurring item'
const ADD_TITLE = 'Add recurring item'
const EDIT_TITLE = 'Edit recurring item'
const DELETE_TITLE = 'Delete recurring item'
const EMPTY_TEXT = 'No recurring items yet.'
const ROW_KEY = 'id'
const HTTP_UNPROCESSABLE_ENTITY = 422
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the recurring items.'
const TYPES_FAILED_MESSAGE = 'Could not load the pay item types.'
const SCHEDULES_FAILED_MESSAGE = 'Could not load the pay schedule history.'
const SAVE_FAILED_MESSAGE = 'Could not save the recurring item.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Recurring item added.'
const UPDATE_SUCCESS_MESSAGE = 'Recurring item updated.'
const DELETE_SUCCESS_MESSAGE = 'Recurring item deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the recurring item.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const recurringItems = ref([])
const payItemTypes = ref([])
const assignments = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const editingItem = ref(null)
const formValues = ref(createEmptyRecurringItemForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)
const deletingItem = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const todayIso = computed(() => getManilaTodayIso(new Date()))
const isDeleteConfirmOpen = computed(() => deletingItem.value !== null)
const deleteMessage = computed(() => (deletingItem.value === null ? '' : buildRecurringItemDeleteMessage(deletingItem.value)))
const formTitle = computed(() => (editingItem.value === null ? ADD_TITLE : EDIT_TITLE))
const startFrequency = computed(() => findAssignmentOn(assignments.value, formValues.value.start_date)?.pay_schedule?.frequency ?? null)
const isEditingLocked = computed(() => editingItem.value?.is_locked === true)
const lockedNote = computed(() => (isEditingLocked.value ? buildLockedItemNote(editingItem.value) : ''))
// a locked item keeps its stored cut-off, so the schedule history must not change it
const cutOffOptions = computed(() => (isEditingLocked.value ? CUT_OFF_OPTIONS : listCutOffOptions(startFrequency.value)))
const typeOptions = computed(() => {
  const listedOptions = listRecurringTypeOptions(payItemTypes.value).map((payItemType) => ({
    value: String(payItemType.id),
    label: buildPayItemTypeOptionLabel(payItemType),
  }))
  const ownType = editingItem.value?.pay_item_type
  if (!ownType || listedOptions.some((option) => option.value === String(ownType.id))) return listedOptions
  return [...listedOptions, { value: String(ownType.id), label: buildPayItemTypeOptionLabel(ownType) }]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadRecurringItems() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchRecurringItems(props.employeeId)
    if (requestId !== listRequestId) return
    recurringItems.value = listResponse?.recurring_items ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function loadPayItemTypes() {
  try {
    const typeResponse = await fetchPayItemTypes({})
    payItemTypes.value = typeResponse?.pay_item_types ?? []
  } catch (error) {
    toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

async function loadAssignments() {
  try {
    const assignmentResponse = await fetchEmployeePaySchedules(props.employeeId)
    assignments.value = assignmentResponse?.pay_schedule_assignments ?? []
  } catch (error) {
    toastRequestError(error, SCHEDULES_FAILED_MESSAGE)
  }
}

function openCreateForm() {
  editingItem.value = null
  formValues.value = createEmptyRecurringItemForm(todayIso.value)
  fieldErrors.value = {}
  isFormOpen.value = true
}

function openEditForm(recurringItem) {
  editingItem.value = recurringItem
  formValues.value = buildFormFromRecurringItem(recurringItem)
  fieldErrors.value = {}
  isFormOpen.value = true
}

function closeForm() {
  if (isSaving.value) return
  isFormOpen.value = false
}

function buildSavePayload() {
  if (isEditingLocked.value) return buildLockedItemPayload(editingItem.value, formValues.value.end_date)
  return buildRecurringItemPayload(formValues.value)
}

function findSaveErrors() {
  if (isEditingLocked.value) return findLockedItemErrors(formValues.value, editingItem.value.min_end_date)
  return findRecurringItemErrors(formValues.value, startFrequency.value)
}

function submitForm() {
  const payload = buildSavePayload()
  if (editingItem.value !== null) return updateRecurringItem(editingItem.value.id, payload)
  return createRecurringItem(props.employeeId, payload)
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY
  if (isInvalid && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  // an approved payroll locked the item after it was listed
  if (!isInvalid || validationErrors) return
  isFormOpen.value = false
  loadRecurringItems()
}

async function saveItem() {
  if (isSaving.value) return
  fieldErrors.value = findSaveErrors()
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  const wasCreating = editingItem.value === null
  isSaving.value = true
  try {
    await submitForm()
    toast.success(wasCreating ? CREATE_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadRecurringItems()
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingItem.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingItem.value) return
  isDeleting.value = true
  try {
    await deleteRecurringItem(deletingItem.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingItem.value = null
    loadRecurringItems()
  }
}

// a cut-off the schedule on the start date no longer offers falls back to every pay period
watch(cutOffOptions, (nextOptions) => {
  if (isEditingLocked.value) return
  if (nextOptions.some((option) => option.value === formValues.value.cutoff)) return
  formValues.value = { ...formValues.value, cutoff: CUTOFF_EVERY }
})
watch(() => props.employeeId, loadRecurringItems)
onMounted(() => {
  loadPayItemTypes()
  loadAssignments()
  loadRecurringItems()
})
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <button v-if="!isReadOnly" type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <DataTable :columns="RECURRING_ITEM_COLUMNS" :rows="recurringItems" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-type="{ row }"><span class="font-semibold">{{ row.pay_item_type.name }}</span></template>
      <template #cell-amount="{ row }"><span class="whitespace-nowrap tabular-nums">{{ formatPeso(row.amount) }}</span></template>
      <template #cell-cutoff="{ row }">{{ getCutOffLabel(row.cutoff) }}</template>
      <template #cell-dates="{ row }"><span class="whitespace-nowrap tabular-nums">{{ formatRecurringDates(row) }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, getRecurringItemChip(row, todayIso).colorClass]">{{ getRecurringItemChip(row, todayIso).label }}</span>
        <span v-if="row.is_locked === true" :class="[CHIP_CLASS, USED_IN_PAYROLL_CHIP.colorClass]" class="ml-1">{{ USED_IN_PAYROLL_CHIP.label }}</span>
      </template>
      <template #actions="{ row }">
        <RecurringItemRowActions
          :recurring-item="row"
          :is-read-only="isReadOnly"
          @edit="openEditForm(row)"
          @delete="deletingItem = row"
        />
      </template>
    </DataTable>

    <Modal :is-open="isFormOpen" :title="formTitle" @close="closeForm">
      <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveItem">
        <p v-if="lockedNote" class="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">{{ lockedNote }}</p>
        <RecurringItemFormFields
          v-model="formValues"
          :field-errors="fieldErrors"
          :type-options="typeOptions"
          :cut-off-options="cutOffOptions"
          :is-disabled="isSaving"
          :is-end-date-only="isEditingLocked"
        />
      </form>
      <template #footer>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeForm">
          Cancel
        </button>
        <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
          {{ isSaving ? 'Saving…' : 'Save' }}
        </button>
      </template>
    </Modal>

    <ConfirmDialog
      :is-open="isDeleteConfirmOpen"
      :title="DELETE_TITLE"
      :message="deleteMessage"
      confirm-label="Delete"
      is-destructive
      :is-loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>
