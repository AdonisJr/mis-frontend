<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import DependentFormFields from '@/components/DependentFormFields.vue'
import DependentRowActions from '@/components/DependentRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import {
  createEmployeeDependent,
  deleteEmployeeDependent,
  fetchEmployeeDependents,
  updateEmployeeDependent,
} from '@/services/employeeDependentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { DEPENDENT_COLUMNS, buildDependentDeleteMessage, buildDependentRows } from '@/utils/dependentDisplay.js'
import {
  DEPENDENT_FIELD_KEYS,
  buildDependentPayload,
  buildFormFromDependent,
  createDependentForm,
  findDependentErrors,
} from '@/utils/dependentForm.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'dependent-form'
const FIELD_ID_PREFIX = 'dependent'
const PANEL_TITLE = 'Dependents'
const ADD_LABEL = 'Add dependent'
const EDIT_TITLE = 'Edit dependent'
const DELETE_TITLE = 'Delete dependent'
const EMPTY_TEXT = 'No dependents yet.'
const ROW_KEY = 'id'
const HTTP_NOT_FOUND = 404
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the dependents.'
const SAVE_FAILED_MESSAGE = 'Could not save the dependent.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Dependent added.'
const UPDATE_SUCCESS_MESSAGE = 'Dependent updated.'
const DELETE_SUCCESS_MESSAGE = 'Dependent deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the dependent.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['stale'])

const dependents = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const editingDependent = ref(null)
const formValues = ref(createDependentForm())
const todayIso = ref(getManilaTodayIso(new Date()))
const fieldErrors = ref({})
const isSaving = ref(false)
const deletingDependent = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const dependentRows = computed(() => buildDependentRows(dependents.value))
const deleteMessage = computed(() => buildDependentDeleteMessage(deletingDependent.value))
const formTitle = computed(() => (editingDependent.value === null ? ADD_LABEL : EDIT_TITLE))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDependents() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchEmployeeDependents(props.employeeId)
    if (requestId !== listRequestId) return
    dependents.value = listResponse?.dependents ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

// a row refusal means the page is stale (separated or newly covered): the parent reloads it all
function reloadStalePage() {
  loadDependents()
  emit('stale')
}

function openForm(dependent) {
  editingDependent.value = dependent
  formValues.value = dependent === null ? createDependentForm() : buildFormFromDependent(dependent)
  todayIso.value = getManilaTodayIso(new Date())
  fieldErrors.value = {}
  isFormOpen.value = true
}

function closeForm() {
  if (isSaving.value) return
  isFormOpen.value = false
}

function submitForm() {
  const payload = buildDependentPayload(formValues.value)
  if (editingDependent.value !== null) return updateEmployeeDependent(editingDependent.value.id, payload)
  return createEmployeeDependent(props.employeeId, payload)
}

function applySaveError(error) {
  const routedError = routeValidationError(error, DEPENDENT_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (!routedError.shouldReload && error.response?.status !== HTTP_NOT_FOUND) return
  isFormOpen.value = false
  reloadStalePage()
}

async function saveDependent() {
  if (isSaving.value) return
  fieldErrors.value = findDependentErrors(formValues.value, todayIso.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  const wasCreating = editingDependent.value === null
  isSaving.value = true
  try {
    await submitForm()
    toast.success(wasCreating ? CREATE_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadDependents()
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingDependent.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingDependent.value) return
  isDeleting.value = true
  try {
    await deleteEmployeeDependent(deletingDependent.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    loadDependents()
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
    reloadStalePage()
  } finally {
    isDeleting.value = false
    deletingDependent.value = null
  }
}

watch(() => props.employeeId, loadDependents)
onMounted(loadDependents)
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <button v-if="!isReadOnly" type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <DataTable :columns="DEPENDENT_COLUMNS" :rows="dependentRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-name="{ row }"><span class="font-semibold">{{ row.name }}</span></template>
      <template #cell-birth_date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.birth_date }}</span></template>
      <template #cell-coverage="{ row }">
        <span v-if="row.coverage" :class="[CHIP_CLASS, row.coverage.colorClass]">{{ row.coverage.label }}</span>
      </template>
      <template #actions="{ row }">
        <DependentRowActions
          :dependent="row.record"
          :is-read-only="isReadOnly"
          @edit="openForm(row.record)"
          @delete="deletingDependent = row.record"
        />
      </template>
    </DataTable>

    <Modal :is-open="isFormOpen" :title="formTitle" @close="closeForm">
      <form :id="FORM_ID" novalidate @submit.prevent="saveDependent">
        <DependentFormFields
          v-model="formValues"
          :field-errors="fieldErrors"
          :id-prefix="FIELD_ID_PREFIX"
          :today-iso="todayIso"
          :is-disabled="isSaving"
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
      :is-open="deletingDependent !== null"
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
