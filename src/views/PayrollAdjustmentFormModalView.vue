<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayrollAdjustmentFormFields from '@/components/PayrollAdjustmentFormFields.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayItemTypes } from '@/services/payItemTypeService.js'
import { createPayrollAdjustment, updatePayrollAdjustment } from '@/services/payrollRunService.js'
import { buildEmployeeOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildAdjustmentPayload,
  buildAdjustmentTypeOptions,
  buildFormFromAdjustment,
  createAdjustmentForm,
  findAdjustmentFormErrors,
} from '@/utils/payrollAdjustmentForm.js'

const FORM_ID = 'payroll-adjustment-form'
const ADD_TITLE = 'Add adjustment'
const EDIT_TITLE = 'Edit adjustment'
// the keys this modal can show next to a field; any other 422 key closes the modal and reloads the run
const FORM_FIELD_KEYS = Object.freeze(['employee_id', 'pay_item_type_id', 'amount', 'reason'])
const SAVE_FAILED_MESSAGE = 'Could not save the adjustment.'
const TYPES_FAILED_MESSAGE = 'Could not load the pay item types.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Adjustment saved.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  runId: { type: Number, default: null },
  adjustment: { type: Object, default: null },
  employeeId: { type: String, default: '' },
  employeeOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const toast = useToast()

const formValues = ref(createAdjustmentForm(''))
const fieldErrors = ref({})
const payItemTypes = ref([])
const isSaving = ref(false)
let typesRequestId = 0

const isEditing = computed(() => props.adjustment !== null)
const isEmployeeFixed = computed(() => isEditing.value || props.employeeId !== '')
const typeOptions = computed(() => buildAdjustmentTypeOptions(payItemTypes.value, props.adjustment?.pay_item_type))
const modalTitle = computed(() => (isEditing.value ? EDIT_TITLE : ADD_TITLE))
const adjustmentEmployeeOptions = computed(() => {
  if (!isEditing.value) return props.employeeOptions
  const hasOwnEmployee = props.employeeOptions.some((option) => option.value === formValues.value.employee_id)
  if (hasOwnEmployee) return props.employeeOptions
  return [...props.employeeOptions, { value: formValues.value.employee_id, label: buildEmployeeOptionLabel(props.adjustment.employee) }]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPayItemTypes() {
  const requestId = ++typesRequestId
  try {
    const typeResponse = await fetchPayItemTypes({})
    if (requestId === typesRequestId) payItemTypes.value = typeResponse?.pay_item_types ?? []
  } catch (error) {
    if (requestId === typesRequestId) toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

function resetModal() {
  formValues.value = isEditing.value ? buildFormFromAdjustment(props.adjustment) : createAdjustmentForm(props.employeeId)
  fieldErrors.value = {}
  isSaving.value = false
  loadPayItemTypes()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    emit('stale')
    return
  }
  if (Object.keys(routedError.fieldErrors).length === 0) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = routedError.fieldErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

function sendAdjustment() {
  const adjustmentPayload = buildAdjustmentPayload(formValues.value)
  if (isEditing.value) return updatePayrollAdjustment(props.adjustment.id, adjustmentPayload)
  return createPayrollAdjustment(props.runId, adjustmentPayload)
}

async function saveAdjustment() {
  if (isSaving.value) return
  fieldErrors.value = findAdjustmentFormErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await sendAdjustment()
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) resetModal()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="modalTitle" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveAdjustment">
      <PayrollAdjustmentFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :employee-options="adjustmentEmployeeOptions"
        :type-options="typeOptions"
        :is-disabled="isSaving"
        :is-employee-fixed="isEmployeeFixed"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
