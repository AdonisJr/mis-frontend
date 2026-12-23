<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import PreviousEmployerIncomeFormFields from '@/components/PreviousEmployerIncomeFormFields.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  createPreviousEmployerIncome,
  deletePreviousEmployerIncome,
  fetchPreviousEmployerIncomes,
  updatePreviousEmployerIncome,
} from '@/services/yearEndPayrollService.js'
import { PREVIOUS_EMPLOYER_COLUMNS, buildPreviousEmployerRows } from '@/utils/annualizationDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildFormFromPreviousEmployerIncome,
  buildPreviousEmployerIncomePayload,
  createPreviousEmployerIncomeForm,
  findPreviousEmployerIncomeErrors,
} from '@/utils/previousEmployerIncomeForm.js'
import { formatYearEndEmployee } from '@/utils/thirteenthMonthDisplay.js'

const FORM_ID = 'previous-employer-income-form'
const MODAL_TITLE_PREFIX = 'Previous employer income · '
const ROW_KEY = 'key'
const EMPTY_TEXT = 'No previous-employer income recorded.'
const ADD_TITLE = 'Add income'
const EDIT_TITLE = 'Edit income'
const FORM_FIELD_KEYS = Object.freeze([
  'year',
  'employer_name',
  'employer_tin',
  'taxable_compensation',
  'non_taxable_compensation',
  'tax_withheld',
])
const LOAD_FAILED_MESSAGE = 'Could not load the previous-employer income.'
const SAVE_FAILED_MESSAGE = 'Could not save the previous-employer income.'
const DELETE_FAILED_MESSAGE = 'Could not delete the previous-employer income.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Previous-employer income saved.'
const DELETE_SUCCESS_MESSAGE = 'Previous-employer income deleted.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employee: { type: Object, default: null },
  defaultYear: { type: String, default: '' },
})

const emit = defineEmits(['changed', 'close'])

const toast = useToast()

const incomes = ref([])
const isLoading = ref(false)
const formValues = ref(createPreviousEmployerIncomeForm(''))
const editingIncomeId = ref(null)
const fieldErrors = ref({})
const isSaving = ref(false)
const deleteTarget = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const rows = computed(() => buildPreviousEmployerRows(incomes.value))
const modalTitle = computed(() => MODAL_TITLE_PREFIX + formatYearEndEmployee(props.employee))
const formTitle = computed(() => (editingIncomeId.value === null ? ADD_TITLE : EDIT_TITLE))
const deleteMessage = computed(() => `Delete the previous-employer income for ${deleteTarget.value?.year}?`)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadIncomes() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const incomeResponse = await fetchPreviousEmployerIncomes(props.employee.id)
    if (requestId !== listRequestId) return
    incomes.value = incomeResponse?.previous_employer_incomes ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function resetForm() {
  editingIncomeId.value = null
  formValues.value = createPreviousEmployerIncomeForm(props.defaultYear)
  fieldErrors.value = {}
}

function startEdit(incomeRow) {
  editingIncomeId.value = incomeRow.income.id
  formValues.value = buildFormFromPreviousEmployerIncome(incomeRow.income)
  fieldErrors.value = {}
}

function closeModal() {
  if (isSaving.value || isDeleting.value) return
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) return toast.error(routedError.message || SAVE_FAILED_MESSAGE)
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

function submitIncome(incomePayload) {
  if (editingIncomeId.value === null) return createPreviousEmployerIncome(props.employee.id, incomePayload)
  return updatePreviousEmployerIncome(editingIncomeId.value, incomePayload)
}

async function saveIncome() {
  if (isSaving.value) return
  fieldErrors.value = findPreviousEmployerIncomeErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await submitIncome(buildPreviousEmployerIncomePayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    resetForm()
    loadIncomes()
    emit('changed')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

async function confirmDelete() {
  if (isDeleting.value) return
  isDeleting.value = true
  try {
    await deletePreviousEmployerIncome(deleteTarget.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    if (editingIncomeId.value === deleteTarget.value.id) resetForm()
    loadIncomes()
    emit('changed')
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deleteTarget.value = null
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (!isNowOpen) return
    incomes.value = []
    resetForm()
    loadIncomes()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="modalTitle" size="lg" @close="closeModal">
    <div class="space-y-4">
      <DataTable :columns="PREVIOUS_EMPLOYER_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
        <template #cell-year="{ row }"><span class="tabular-nums">{{ row.yearText }}</span></template>
        <template #cell-employer_name="{ row }">{{ row.employerName }}</template>
        <template #cell-employer_tin="{ row }"><span class="tabular-nums">{{ row.employerTinText }}</span></template>
        <template #cell-taxable_compensation="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.taxableText }}</span></template>
        <template #cell-non_taxable_compensation="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.nonTaxableText }}</span></template>
        <template #cell-tax_withheld="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.taxWithheldText }}</span></template>
        <template #actions="{ row }">
          <div class="flex justify-end gap-2">
            <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" :aria-label="`Edit income for ${row.yearText}`" @click="startEdit(row)">Edit</button>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" :disabled="isSaving" :aria-label="`Delete income for ${row.yearText}`" @click="deleteTarget = row.income">Delete</button>
          </div>
        </template>
      </DataTable>
      <form :id="FORM_ID" novalidate class="space-y-3 border-t border-line pt-4" @submit.prevent="saveIncome">
        <h3 class="text-sm font-bold text-ink">{{ formTitle }}</h3>
        <PreviousEmployerIncomeFormFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving" />
      </form>
    </div>
    <template #footer>
      <button v-if="editingIncomeId !== null" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="resetForm">Cancel edit</button>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Close</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save income' }}
      </button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="deleteTarget !== null"
    title="Delete income"
    :message="deleteMessage"
    confirm-label="Delete"
    is-destructive
    :is-loading="isDeleting"
    @confirm="confirmDelete"
    @cancel="deleteTarget = null"
  />
</template>
