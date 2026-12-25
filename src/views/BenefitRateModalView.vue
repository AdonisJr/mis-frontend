<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import BenefitRateFormFields from '@/components/BenefitRateFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { createBenefitPlanRate } from '@/services/benefitPlanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { RATE_FIELD_KEYS, buildRatePayload, createRateForm, findRateErrors } from '@/utils/benefitPlanForm.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'benefit-rate-form'
const FIELD_ID_PREFIX = 'benefit-rate'
const MODAL_TITLE = 'Add rate'
const HTTP_NOT_FOUND = 404

const SAVE_SUCCESS_MESSAGE = 'Rate added.'
const SAVE_FAILED_MESSAGE = 'Could not add the rate.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  plan: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const formValues = ref(createRateForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isOpen = computed(() => props.plan !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, RATE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (!routedError.shouldReload && error.response?.status !== HTTP_NOT_FOUND) return
  emit('stale')
  emit('close')
}

async function saveRate() {
  if (isSaving.value) return
  fieldErrors.value = findRateErrors(formValues.value, '')
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const planResponse = await createBenefitPlanRate(props.plan.id, buildRatePayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved', planResponse?.benefit_plan)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(isOpen, (isNowOpen) => {
  if (!isNowOpen) return
  formValues.value = createRateForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
})
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <form :id="FORM_ID" novalidate @submit.prevent="saveRate">
      <BenefitRateFormFields v-model="formValues" :field-errors="fieldErrors" :id-prefix="FIELD_ID_PREFIX" :is-disabled="isSaving" />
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
