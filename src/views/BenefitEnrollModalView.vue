<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import BenefitEnrollmentFormFields from '@/components/BenefitEnrollmentFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { createBenefitEnrollment } from '@/services/benefitEnrollmentService.js'
import { fetchBenefitPlans } from '@/services/benefitPlanService.js'
import { fetchEmployeeDependents } from '@/services/employeeDependentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  ENROLLMENT_FIELD_KEYS,
  buildEnrollmentPayload,
  createEnrollmentForm,
  findEnrollmentErrors,
  toggleDependentId,
} from '@/utils/benefitEnrollmentForm.js'
import { formatEligibilityText, formatPlanLabel } from '@/utils/benefitPlanDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'benefit-enroll-form'
const FIELD_ID_PREFIX = 'benefit-enroll'
const MODAL_TITLE = 'Enroll in a plan'
const NO_PLANS_TEXT = 'No active benefit plans.'
const ACTIVE_PLANS_PARAMS = Object.freeze({ is_active: 1 })
const OPTION_SEPARATOR = ' · '

const LOAD_FAILED_MESSAGE = 'Could not load the plans and dependents.'
const SAVE_SUCCESS_MESSAGE = 'Employee enrolled.'
const SAVE_FAILED_MESSAGE = 'Could not enroll the employee.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const formValues = ref(createEnrollmentForm(''))
const plans = ref([])
const dependents = ref([])
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
let optionRequestId = 0

const toast = useToast()

const planOptions = computed(() =>
  plans.value.map((plan) => ({
    value: String(plan.id),
    label: [formatPlanLabel(plan), formatEligibilityText(plan)].join(OPTION_SEPARATOR),
  })),
)
const hasNoPlans = computed(() => !isLoading.value && plans.value.length === 0)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOptions() {
  const requestId = ++optionRequestId
  isLoading.value = true
  try {
    const [planResponse, dependentResponse] = await Promise.all([
      fetchBenefitPlans(ACTIVE_PLANS_PARAMS),
      fetchEmployeeDependents(props.employeeId),
    ])
    if (requestId !== optionRequestId) return
    plans.value = planResponse?.benefit_plans ?? []
    dependents.value = dependentResponse?.dependents ?? []
  } catch (error) {
    if (requestId !== optionRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === optionRequestId) isLoading.value = false
  }
}

function resetModal() {
  formValues.value = createEnrollmentForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
  plans.value = []
  dependents.value = []
  loadOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function toggleDependent(dependentId) {
  formValues.value = toggleDependentId(formValues.value, dependentId)
}

function applySaveError(error) {
  const routedError = routeValidationError(error, ENROLLMENT_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (!routedError.shouldReload) return
  emit('stale')
  emit('close')
}

async function saveEnrollment() {
  if (isSaving.value) return
  fieldErrors.value = findEnrollmentErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createBenefitEnrollment(props.employeeId, buildEnrollmentPayload(formValues.value))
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
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="closeModal">
    <p v-if="hasNoPlans" class="mb-3 rounded-md bg-warning-soft px-3 py-2 text-sm text-warning">{{ NO_PLANS_TEXT }}</p>
    <form :id="FORM_ID" novalidate @submit.prevent="saveEnrollment">
      <BenefitEnrollmentFormFields
        v-model="formValues"
        :plan-options="planOptions"
        :dependents="dependents"
        :field-errors="fieldErrors"
        :id-prefix="FIELD_ID_PREFIX"
        :is-disabled="isSaving || isLoading"
        @toggle-dependent="toggleDependent"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading || hasNoPlans">
        {{ isSaving ? 'Saving…' : 'Enroll' }}
      </button>
    </template>
  </Modal>
</template>
