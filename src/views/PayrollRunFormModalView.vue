<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayrollEmployeePicker from '@/components/PayrollEmployeePicker.vue'
import PayrollRunFormFields from '@/components/PayrollRunFormFields.vue'
import { fetchAllHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createPayrollRun } from '@/services/payrollRunService.js'
import PayPeriodPickerPanelView from '@/views/PayPeriodPickerPanelView.vue'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { buildLeaveEmployeeOptions } from '@/utils/leaveRequestDisplay.js'
import { RUN_TYPE_OFF_CYCLE, RUN_TYPE_REGULAR } from '@/utils/payrollRunDisplay.js'
import {
  applySelectedPeriod,
  buildRunPayload,
  createRunForm,
  findRunFormErrors,
  readEmployeeIdsError,
  toggleEmployeeId,
} from '@/utils/payrollRunForm.js'

const FORM_ID = 'payroll-run-form'
const MODAL_TITLE = 'New payroll run'
// the keys this modal can show next to a field; any other 422 key is a toast only
const FORM_FIELD_KEYS = Object.freeze(['type', 'pay_period_id', 'pay_date', 'employee_ids', 'employee_ids.*'])
const SAVE_FAILED_MESSAGE = 'Could not create the payroll run.'
const EMPLOYEES_FAILED_MESSAGE = 'Could not load the employees.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Payroll run created. Compute it next.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['close', 'saved'])

const toast = useToast()

const formValues = ref(createRunForm())
const fieldErrors = ref({})
const employeeOptions = ref([])
const isLoadingEmployees = ref(false)
const isSaving = ref(false)
let hasLoadedEmployees = false
let employeesRequestId = 0

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadEmployees() {
  if (hasLoadedEmployees) return
  const requestId = ++employeesRequestId
  isLoadingEmployees.value = true
  try {
    const employeeResponse = await fetchAllHrEmployees({})
    if (requestId !== employeesRequestId) return
    employeeOptions.value = buildLeaveEmployeeOptions(employeeResponse?.employees)
    hasLoadedEmployees = true
  } catch (error) {
    if (requestId !== employeesRequestId) return
    toastRequestError(error, EMPLOYEES_FAILED_MESSAGE)
  } finally {
    if (requestId === employeesRequestId) isLoadingEmployees.value = false
  }
}

function resetModal() {
  formValues.value = createRunForm()
  fieldErrors.value = {}
  isSaving.value = false
  hasLoadedEmployees = false
  employeesRequestId += 1
  isLoadingEmployees.value = false
  employeeOptions.value = []
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function selectPeriod(period) {
  formValues.value = applySelectedPeriod(formValues.value, period)
}

function toggleEmployee(employeeIdText) {
  const employeeIds = toggleEmployeeId(formValues.value.employee_ids, employeeIdText)
  formValues.value = { ...formValues.value, employee_ids: employeeIds }
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  const hasFieldErrors = Object.keys(routedError.fieldErrors).length > 0
  fieldErrors.value = routedError.fieldErrors
  // there is no run to reload here, so the modal stays open
  if (routedError.shouldReload) return toast.error(routedError.message || SAVE_FAILED_MESSAGE)
  if (hasFieldErrors) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveRun() {
  if (isSaving.value) return
  fieldErrors.value = findRunFormErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const createResponse = await createPayrollRun(buildRunPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved', createResponse?.payroll_run)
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

watch(
  () => formValues.value.type,
  (runType) => {
    if (props.isOpen && runType === RUN_TYPE_OFF_CYCLE) loadEmployees()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveRun">
      <PayrollRunFormFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving">
        <template #period>
          <PayPeriodPickerPanelView v-if="isOpen && formValues.type === RUN_TYPE_REGULAR" @select="selectPeriod" />
        </template>
        <template #employees>
          <PayrollEmployeePicker
            :options="employeeOptions"
            :selected-ids="formValues.employee_ids"
            :error-text="readEmployeeIdsError(fieldErrors)"
            :is-loading="isLoadingEmployees"
            :is-disabled="isSaving"
            @toggle="toggleEmployee"
          />
        </template>
      </PayrollRunFormFields>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Create run' }}
      </button>
    </template>
  </Modal>
</template>
