<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import PayrollEmployeePicker from '@/components/PayrollEmployeePicker.vue'
import YearEndRunFormFields from '@/components/YearEndRunFormFields.vue'
import { PAYROLL_RUN_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchAllHrEmployees } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  createAnnualizationRun,
  createFinalPayRun,
  createThirteenthMonthRun,
  fetchAllAnnualizationPreview,
  fetchAllThirteenthMonthPreview,
} from '@/services/yearEndPayrollService.js'
import { buildAnnualizationParams, buildAnnualizationPickerOptions } from '@/utils/annualizationDisplay.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { RUN_PURPOSE_ANNUALIZATION, RUN_PURPOSE_FINAL_PAY, RUN_PURPOSE_THIRTEENTH_MONTH } from '@/utils/payrollRunDisplay.js'
import { readEmployeeIdsError, toggleEmployeeId } from '@/utils/payrollRunForm.js'
import { buildThirteenthMonthParams, buildThirteenthMonthPickerOptions } from '@/utils/thirteenthMonthDisplay.js'
import {
  buildAnnualizationRunPayload,
  buildFinalPayRunPayload,
  buildThirteenthMonthRunPayload,
  createYearEndRunForm,
  findFinalPayDateError,
  findYearEndRunErrors,
  listUsableOptionIds,
} from '@/utils/yearEndRunForm.js'

const FORM_ID = 'year-end-run-form'
const MODAL_TITLES = Object.freeze({
  [RUN_PURPOSE_THIRTEENTH_MONTH]: 'New 13th-month run',
  [RUN_PURPOSE_ANNUALIZATION]: 'New annualization run',
  [RUN_PURPOSE_FINAL_PAY]: 'New final pay run',
})
// the keys this modal can show next to a field; any other 422 key is a toast, close and reload
const FORM_FIELD_KEYS = Object.freeze(['pay_date', 'percent', 'employee_ids', 'employee_ids.*'])
const SAVE_FAILED_MESSAGE = 'Could not create the payroll run.'
const EMPLOYEES_FAILED_MESSAGE = 'Could not load the employees.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Payroll run created. Compute it next.'
const EMPLOYEE_ID_FIELD = 'employee_ids'
const PAY_DATE_FIELD = 'pay_date'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  purpose: { type: String, required: true },
  year: { type: Number, default: null },
  percent: { type: String, default: '' },
  employeeId: { type: Number, default: null },
  separationDate: { type: String, default: null },
})

const emit = defineEmits(['close', 'reload'])

const router = useRouter()
const toast = useToast()

const formValues = ref(createYearEndRunForm(''))
const fieldErrors = ref({})
const pickerOptions = ref([])
const isLoadingEmployees = ref(false)
const isSaving = ref(false)
let pickerRequestId = 0

const modalTitle = computed(() => MODAL_TITLES[props.purpose] ?? MODAL_TITLES[RUN_PURPOSE_FINAL_PAY])
const hasPicker = computed(() => props.purpose !== RUN_PURPOSE_FINAL_PAY)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function fetchPreviewRows() {
  if (props.purpose === RUN_PURPOSE_THIRTEENTH_MONTH) {
    return fetchAllThirteenthMonthPreview(buildThirteenthMonthParams({ year: String(props.year), percent: props.percent }))
  }
  return fetchAllAnnualizationPreview(buildAnnualizationParams({ year: String(props.year) }))
}

function buildPickerOptions(previewRows, activeEmployeeIds) {
  if (props.purpose === RUN_PURPOSE_THIRTEENTH_MONTH) return buildThirteenthMonthPickerOptions(previewRows, activeEmployeeIds)
  return buildAnnualizationPickerOptions(previewRows, activeEmployeeIds)
}

async function loadPickerOptions() {
  const requestId = ++pickerRequestId
  isLoadingEmployees.value = true
  try {
    const [employeeResponse, previewRows] = await Promise.all([fetchAllHrEmployees({}), fetchPreviewRows()])
    if (requestId !== pickerRequestId) return
    const activeEmployeeIds = new Set((employeeResponse?.employees ?? []).map((employee) => employee.id))
    pickerOptions.value = buildPickerOptions(previewRows, activeEmployeeIds)
    formValues.value = { ...formValues.value, [EMPLOYEE_ID_FIELD]: listUsableOptionIds(pickerOptions.value) }
  } catch (error) {
    if (requestId !== pickerRequestId) return
    toastRequestError(error, EMPLOYEES_FAILED_MESSAGE)
  } finally {
    if (requestId === pickerRequestId) isLoadingEmployees.value = false
  }
}

function resetModal() {
  formValues.value = { ...createYearEndRunForm(getManilaTodayIso(new Date())), percent: props.percent }
  fieldErrors.value = {}
  pickerOptions.value = []
  isSaving.value = false
  pickerRequestId += 1
  isLoadingEmployees.value = false
  if (hasPicker.value) loadPickerOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function toggleEmployee(employeeIdText) {
  const employeeIds = toggleEmployeeId(formValues.value.employee_ids, employeeIdText)
  formValues.value = { ...formValues.value, [EMPLOYEE_ID_FIELD]: employeeIds }
}

function findFormErrors() {
  const formErrors = findYearEndRunErrors(formValues.value, props.purpose)
  if (props.purpose !== RUN_PURPOSE_FINAL_PAY || formErrors[PAY_DATE_FIELD]) return formErrors
  const dateMessage = findFinalPayDateError(formValues.value, props.separationDate)
  return dateMessage === '' ? formErrors : { ...formErrors, [PAY_DATE_FIELD]: [dateMessage] }
}

function submitRun() {
  if (props.purpose === RUN_PURPOSE_THIRTEENTH_MONTH) return createThirteenthMonthRun(buildThirteenthMonthRunPayload(formValues.value))
  if (props.purpose === RUN_PURPOSE_ANNUALIZATION) return createAnnualizationRun(buildAnnualizationRunPayload(formValues.value))
  return createFinalPayRun(props.employeeId, buildFinalPayRunPayload(formValues.value))
}

function applySaveError(error) {
  const routedError = routeValidationError(error, FORM_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    emit('reload')
    return
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveRun() {
  if (isSaving.value) return
  fieldErrors.value = findFormErrors()
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const createResponse = await submitRun()
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('close')
    router.push({ name: PAYROLL_RUN_DETAIL_ROUTE_NAME, params: { runId: String(createResponse.payroll_run.id) } })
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
  <Modal :is-open="isOpen" :title="modalTitle" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveRun">
      <YearEndRunFormFields v-model="formValues" :purpose="purpose" :field-errors="fieldErrors" :is-disabled="isSaving">
        <template #employees>
          <PayrollEmployeePicker
            v-if="hasPicker"
            :options="pickerOptions"
            :selected-ids="formValues.employee_ids"
            :error-text="readEmployeeIdsError(fieldErrors)"
            :is-loading="isLoadingEmployees"
            :is-disabled="isSaving"
            @toggle="toggleEmployee"
          />
        </template>
      </YearEndRunFormFields>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoadingEmployees">
        {{ isSaving ? 'Saving…' : 'Create run' }}
      </button>
    </template>
  </Modal>
</template>
