<script setup>
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import HireFormFields from '@/components/HireFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { fetchAllDepartments } from '@/services/departmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchOnboardingTemplates } from '@/services/onboardingService.js'
import { fetchAllPositions } from '@/services/positionService.js'
import { hireApplication } from '@/services/recruitmentService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { formatApplicantName } from '@/utils/applicantDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  HIRE_FIELD_KEYS,
  buildHirePayload,
  createHireForm,
  findHireErrors,
  pickDefaultTemplateId,
} from '@/utils/hireForm.js'

const FORM_ID = 'hire-form'
const ACTIVE_STATUS = 'active'
const ONBOARDING_TAB = 'onboarding'
const HTTP_NOT_FOUND = 404

const OPTIONS_FAILED_MESSAGE = 'Could not load the positions, departments and templates.'
const HIRE_FAILED_MESSAGE = 'Could not hire the applicant.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  application: { type: Object, default: null },
  opening: { type: Object, default: null },
})

const emit = defineEmits(['close', 'stale'])

const formValues = ref(createHireForm(null, ''))
const fieldErrors = ref({})
const positions = ref([])
const departments = ref([])
const templates = ref([])
const isSaving = ref(false)
let optionsRequestId = 0

const toast = useToast()
const router = useRouter()

const isOpen = computed(() => props.application !== null)
const applicantName = computed(() => formatApplicantName(props.application?.applicant))
const positionOptions = computed(() =>
  appendOwnChoice(
    positions.value.map((position) => ({ value: String(position.id), label: position.title })),
    toChoice(props.opening?.position?.id, props.opening?.position?.title),
  ),
)
const departmentOptions = computed(() =>
  appendOwnChoice(
    departments.value.map((department) => ({ value: String(department.id), label: department.name })),
    toChoice(props.opening?.department?.id, props.opening?.department?.name),
  ),
)
const templateOptions = computed(() =>
  templates.value.map((template) => ({
    value: String(template.id),
    label: template.is_default === true ? `${template.name} (default)` : template.name,
  })),
)

function toChoice(choiceId, choiceLabel) {
  return choiceId === undefined ? null : { value: String(choiceId), label: choiceLabel }
}

// the opening's own inactive position or department stays selectable
function appendOwnChoice(activeChoices, ownChoice) {
  if (ownChoice === null || activeChoices.some((choice) => choice.value === ownChoice.value)) return activeChoices
  return [...activeChoices, ownChoice]
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOptions() {
  const requestId = ++optionsRequestId
  try {
    const [positionResponse, departmentResponse, templateResponse] = await Promise.all([
      fetchAllPositions({ status: ACTIVE_STATUS }),
      fetchAllDepartments({ status: ACTIVE_STATUS }),
      fetchOnboardingTemplates(),
    ])
    if (requestId !== optionsRequestId) return
    positions.value = positionResponse?.positions ?? []
    departments.value = departmentResponse?.departments ?? []
    templates.value = templateResponse?.onboarding_templates ?? []
    formValues.value = { ...formValues.value, onboarding_template_id: pickDefaultTemplateId(templates.value) }
  } catch (error) {
    if (requestId === optionsRequestId) toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  }
}

function resetModal() {
  fieldErrors.value = {}
  isSaving.value = false
  if (props.application === null) return
  formValues.value = createHireForm(props.opening, getManilaTodayIso(new Date()))
  loadOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function finishStale() {
  emit('stale')
  emit('close')
}

function applyHireError(error) {
  const routedError = routeValidationError(error, HIRE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || HIRE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, HIRE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_NOT_FOUND) finishStale()
}

function openHiredEmployee(hiredEmployee) {
  toast.success(`Hired as ${hiredEmployee.employee_no}.`)
  emit('close')
  router.push({
    name: EMPLOYEE_DETAIL_ROUTE_NAME,
    params: { employeeId: String(hiredEmployee.id) },
    query: { tab: ONBOARDING_TAB },
  })
}

async function saveHire() {
  if (isSaving.value) return
  fieldErrors.value = findHireErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  isSaving.value = true
  try {
    const hireResponse = await hireApplication(props.application.id, buildHirePayload(formValues.value))
    openHiredEmployee(hireResponse.employee)
  } catch (error) {
    applyHireError(error)
  } finally {
    isSaving.value = false
  }
}

watch(() => props.application, resetModal)
</script>

<template>
  <Modal :is-open="isOpen" title="Hire applicant" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveHire">
      <p class="text-sm text-ink">{{ applicantName }}</p>
      <HireFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :position-options="positionOptions"
        :department-options="departmentOptions"
        :template-options="templateOptions"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Hiring…' : 'Hire' }}
      </button>
    </template>
  </Modal>
</template>
