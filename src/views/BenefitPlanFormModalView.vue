<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import BenefitPlanFormFields from '@/components/BenefitPlanFormFields.vue'
import BenefitRateFormFields from '@/components/BenefitRateFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { createBenefitPlan, updateBenefitPlan } from '@/services/benefitPlanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  BENEFIT_PLAN_FIELD_KEYS,
  buildBenefitPlanPayload,
  buildCreatePlanPayload,
  buildFormFromBenefitPlan,
  createBenefitPlanForm,
  findBenefitPlanErrors,
} from '@/utils/benefitPlanForm.js'
import { buildRateSummaryText, buildShareSplitText } from '@/utils/benefitPremiumDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'benefit-plan-form'
const FIELD_ID_PREFIX = 'benefit-plan'
const RATE_ID_PREFIX = 'benefit-plan-rate'
const RATE_ERROR_PREFIX = 'rate.'
const ADD_TITLE = 'Add plan'
const EDIT_TITLE = 'Edit plan'
const FIRST_RATE_TITLE = 'First rate'
const CURRENT_RATE_TITLE = 'Current rate'
const ADD_RATE_HINT = 'Add rate on the plan page.'
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not save the plan.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  plan: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const formValues = ref(createBenefitPlanForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isCreating = computed(() => props.plan === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  const todayIso = getManilaTodayIso(new Date())
  formValues.value = isCreating.value ? createBenefitPlanForm(todayIso) : buildFormFromBenefitPlan(props.plan)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function submitForm() {
  if (isCreating.value) return createBenefitPlan(buildCreatePlanPayload(formValues.value))
  return updateBenefitPlan(props.plan.id, buildBenefitPlanPayload(formValues.value))
}

function applySaveError(error) {
  const routedError = routeValidationError(error, BENEFIT_PLAN_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (!routedError.shouldReload && error.response?.status !== HTTP_NOT_FOUND) return
  emit('stale')
  emit('close')
}

async function savePlan() {
  if (isSaving.value) return
  fieldErrors.value = findBenefitPlanErrors(formValues.value, isCreating.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const planResponse = await submitForm()
    emit('saved', planResponse?.benefit_plan)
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
  <Modal :is-open="isOpen" :title="formTitle" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="savePlan">
      <BenefitPlanFormFields v-model="formValues" :field-errors="fieldErrors" :id-prefix="FIELD_ID_PREFIX" :is-disabled="isSaving" />
      <div v-if="isCreating" class="space-y-3 border-t border-line pt-4">
        <h3 class="text-sm font-bold text-ink">{{ FIRST_RATE_TITLE }}</h3>
        <BenefitRateFormFields
          :model-value="formValues.rate"
          :field-errors="fieldErrors"
          :error-key-prefix="RATE_ERROR_PREFIX"
          :id-prefix="RATE_ID_PREFIX"
          :is-disabled="isSaving"
          @update:model-value="formValues = { ...formValues, rate: $event }"
        />
      </div>
      <div v-else class="space-y-1 border-t border-line pt-4 text-sm text-ink">
        <h3 class="font-bold">{{ CURRENT_RATE_TITLE }}</h3>
        <p class="tabular-nums">{{ buildRateSummaryText(plan.current_rate) }}</p>
        <p class="tabular-nums">{{ buildShareSplitText(plan.current_rate) }}</p>
        <p class="text-xs text-ink-muted">{{ ADD_RATE_HINT }}</p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
