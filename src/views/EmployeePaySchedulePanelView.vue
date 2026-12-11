<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import PayScheduleAssignmentFields from '@/components/PayScheduleAssignmentFields.vue'
import PayScheduleAssignmentList from '@/components/PayScheduleAssignmentList.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  assignEmployeePaySchedule,
  fetchEmployeePaySchedules,
  fetchPaySchedules,
} from '@/services/payScheduleService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { findCurrentAssignment, getFrequencyLabel } from '@/utils/payPeriodDisplay.js'
import {
  buildAssignmentPayload,
  createAssignmentForm,
  findAssignmentErrors,
} from '@/utils/payScheduleForm.js'

const FORM_ID = 'employee-pay-schedule-form'
const PANEL_TITLE = 'Pay schedule'
const CHANGE_LABEL = 'Change schedule'
const MODAL_TITLE = 'Change pay schedule'
const HTTP_UNPROCESSABLE_ENTITY = 422
const ACTIVE_STATUS = 'active'

const LOAD_FAILED_MESSAGE = 'Could not load the pay schedule history.'
const OPTIONS_FAILED_MESSAGE = 'Could not load the pay schedules.'
const SAVE_FAILED_MESSAGE = 'Could not change the pay schedule.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Pay schedule changed.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const assignments = ref([])
const currentAssignmentId = ref(null)
const scheduleOptions = ref([])
const isFormOpen = ref(false)
const formValues = ref(createAssignmentForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)
let listRequestId = 0

const toast = useToast()

// be sends the assignments by effective_from desc, so the first one is the latest
const latestEffectiveFrom = computed(() => assignments.value[0]?.effective_from ?? null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadAssignments() {
  const requestId = ++listRequestId
  try {
    const assignmentResponse = await fetchEmployeePaySchedules(props.employeeId)
    if (requestId !== listRequestId) return
    assignments.value = assignmentResponse?.pay_schedule_assignments ?? []
    currentAssignmentId.value = findCurrentAssignment(assignmentResponse)?.id ?? null
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  }
}

async function loadScheduleOptions() {
  try {
    const scheduleResponse = await fetchPaySchedules({ status: ACTIVE_STATUS })
    const scheduleList = scheduleResponse?.pay_schedules ?? []
    scheduleOptions.value = scheduleList.map((schedule) => ({
      value: String(schedule.id),
      label: `${schedule.name} (${getFrequencyLabel(schedule.frequency)})`,
    }))
  } catch (error) {
    toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function openChange() {
  formValues.value = createAssignmentForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
  isFormOpen.value = true
  loadScheduleOptions()
}

function closeChange() {
  if (isSaving.value) return
  isFormOpen.value = false
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function saveAssignment() {
  if (isSaving.value) return
  fieldErrors.value = findAssignmentErrors(formValues.value, latestEffectiveFrom.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await assignEmployeePaySchedule(props.employeeId, buildAssignmentPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadAssignments()
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(() => props.employeeId, loadAssignments)
onMounted(loadAssignments)
</script>

<template>
  <section class="rounded-lg border border-line">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h3 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h3>
      <button v-if="!isReadOnly" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="openChange">
        {{ CHANGE_LABEL }}
      </button>
    </div>
    <div class="px-4 py-3">
      <PayScheduleAssignmentList :assignments="assignments" :current-assignment-id="currentAssignmentId" />
    </div>
  </section>

  <Modal :is-open="isFormOpen" :title="MODAL_TITLE" @close="closeChange">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveAssignment">
      <PayScheduleAssignmentFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :schedule-options="scheduleOptions"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeChange">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
