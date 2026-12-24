<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import LeaveRequestFormFields from '@/components/LeaveRequestFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createLeaveRequest, fetchLeaveDayCount } from '@/services/leaveRequestService.js'
import { createMyLeaveRequest, fetchMyLeaveDayCount } from '@/services/meService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { buildDayCountText } from '@/utils/leaveRequestDisplay.js'
import {
  buildDayCountParams,
  buildLeaveRequestPayload,
  buildMaxDaysMessage,
  canPickHalfDay,
  clearUnfitPortion,
  createEmptyLeaveRequestForm,
  findLeaveRequestFormErrors,
  isOverRequestLimit,
} from '@/utils/leaveRequestForm.js'
import { buildOwnLeavePayload, omitEmployeeId } from '@/utils/selfServiceForm.js'

const FORM_ID = 'leave-request-form'
const MODAL_TITLE = 'Add leave request'
const HTTP_UNPROCESSABLE_ENTITY = 422
const DAY_COUNT_DEBOUNCE_MS = 300
const ZERO_DAYS_HUNDREDTHS = 0

const SAVE_FAILED_MESSAGE = 'Could not save the leave request.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Leave request entered. It now waits for approval.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employeeId: { type: Number, default: null },
  isSelfService: { type: Boolean, default: false },
  employeeOptions: { type: Array, default: () => [] },
  leaveTypeOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyLeaveRequestForm('', ''))
const fieldErrors = ref({})
const dayCountResponse = ref(null)
const isSaving = ref(false)
let dayCountRequestId = 0
let dayCountTimer = null

const toast = useToast()

const selectedTypeOption = computed(
  () => props.leaveTypeOptions.find((typeOption) => typeOption.value === formValues.value.leave_type_id) ?? null,
)
const isEmployeeFixed = computed(() => props.employeeId !== null)
const isPortionShown = computed(() => canPickHalfDay(formValues.value, selectedTypeOption.value))
// be lists no HR-only type on /me and forces is_confirmed false, so self mode never asks for a confirmation
const isConfirmationShown = computed(() => !props.isSelfService && selectedTypeOption.value?.requiresConfirmation === true)
const dayCountKey = computed(() => JSON.stringify(buildDayCountParams(formValues.value)))
const dayCountText = computed(() => buildDayCountText(dayCountResponse.value, selectedTypeOption.value))
const isOverLimit = computed(() => isOverRequestLimit(dayCountResponse.value, selectedTypeOption.value))
const isZeroDays = computed(() => toSignedCents(dayCountResponse.value?.days) === ZERO_DAYS_HUNDREDTHS)
const isSaveBlocked = computed(() => isSaving.value || isOverLimit.value || isZeroDays.value)
const shownErrors = computed(() => {
  if (!isOverLimit.value) return fieldErrors.value
  return { ...fieldErrors.value, end_date: [buildMaxDaysMessage(selectedTypeOption.value.maxDaysPerRequest)] }
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function requestDayCount(dayCountParams) {
  if (props.isSelfService) return fetchMyLeaveDayCount(omitEmployeeId(dayCountParams))
  return fetchLeaveDayCount(dayCountParams)
}

function submitRequest(requestPayload) {
  if (props.isSelfService) return createMyLeaveRequest(buildOwnLeavePayload(requestPayload))
  return createLeaveRequest(requestPayload)
}

async function loadDayCount() {
  const dayCountParams = buildDayCountParams(formValues.value)
  if (dayCountParams === null) return
  const requestId = ++dayCountRequestId
  try {
    const countResponse = await requestDayCount(dayCountParams)
    if (requestId === dayCountRequestId) dayCountResponse.value = countResponse
  } catch {
    // the count is advisory: be checks the range again on save
    if (requestId === dayCountRequestId) dayCountResponse.value = null
  }
}

function scheduleDayCount() {
  clearTimeout(dayCountTimer)
  dayCountRequestId += 1
  dayCountResponse.value = null
  dayCountTimer = setTimeout(loadDayCount, DAY_COUNT_DEBOUNCE_MS)
}

function resetModal() {
  const employeeIdText = props.employeeId === null ? '' : String(props.employeeId)
  formValues.value = createEmptyLeaveRequestForm(employeeIdText, getManilaTodayIso(new Date()))
  fieldErrors.value = {}
  isSaving.value = false
  scheduleDayCount()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors
  if (!isInvalid) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = validationErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

async function saveLeaveRequest() {
  if (isSaveBlocked.value) return
  fieldErrors.value = findLeaveRequestFormErrors(formValues.value, selectedTypeOption.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await submitRequest(buildLeaveRequestPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(formValues, (nextForm) => {
  const fittedForm = clearUnfitPortion(nextForm, selectedTypeOption.value)
  if (fittedForm !== nextForm) formValues.value = fittedForm
})

watch(dayCountKey, scheduleDayCount)

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) resetModal()
  },
)

onBeforeUnmount(() => clearTimeout(dayCountTimer))
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveLeaveRequest">
      <LeaveRequestFormFields
        v-model="formValues"
        :employee-options="employeeOptions"
        :leave-type-options="leaveTypeOptions"
        :field-errors="shownErrors"
        :is-disabled="isSaving"
        :is-employee-fixed="isEmployeeFixed"
        :can-pick-half-day="isPortionShown"
        :is-confirmation-shown="isConfirmationShown"
        :day-count-text="dayCountText"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaveBlocked">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
