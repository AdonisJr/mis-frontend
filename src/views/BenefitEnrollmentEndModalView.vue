<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { endBenefitEnrollment } from '@/services/benefitEnrollmentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { END_FIELD_KEYS, buildEndPayload, createEndForm, findEndErrors } from '@/utils/benefitEnrollmentForm.js'
import { formatPlanLabel } from '@/utils/benefitPlanDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FORM_ID = 'benefit-end-form'
const DATE_ID = 'benefit-end-date'
const DATE_ERROR_ID = 'benefit-end-date-error'
const MODAL_TITLE = 'End enrollment'
const HTTP_NOT_FOUND = 404

const SAVE_SUCCESS_MESSAGE = 'Enrollment ended.'
const SAVE_FAILED_MESSAGE = 'Could not end the enrollment.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  enrollment: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const formValues = ref(createEndForm(''))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isOpen = computed(() => props.enrollment !== null)
const dateError = computed(() => getFirstFieldError(fieldErrors.value, 'end_date'))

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
  const routedError = routeValidationError(error, END_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (!routedError.shouldReload && error.response?.status !== HTTP_NOT_FOUND) return
  emit('stale')
  emit('close')
}

async function saveEnd() {
  if (isSaving.value) return
  fieldErrors.value = findEndErrors(formValues.value, props.enrollment)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await endBenefitEnrollment(props.enrollment.id, buildEndPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved')
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(isOpen, (isNowOpen) => {
  if (!isNowOpen) return
  formValues.value = createEndForm(getManilaTodayIso(new Date()))
  fieldErrors.value = {}
})
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <form v-if="enrollment" :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveEnd">
      <dl class="space-y-1 text-sm text-ink">
        <div class="flex gap-2">
          <dt class="font-semibold">Plan:</dt>
          <dd>{{ formatPlanLabel(enrollment.benefit_plan) }}</dd>
        </div>
        <div class="flex gap-2">
          <dt class="font-semibold">Employee:</dt>
          <dd>{{ formatEmployeeName(enrollment.employee) }}</dd>
        </div>
        <div class="flex gap-2">
          <dt class="font-semibold">Effective date:</dt>
          <dd class="tabular-nums">{{ formatDisplayDate(enrollment.effective_date) }}</dd>
        </div>
      </dl>
      <div>
        <label :for="DATE_ID" class="mb-1 block text-sm font-semibold text-ink">End date</label>
        <input
          :id="DATE_ID"
          v-model="formValues.end_date"
          type="date"
          :min="enrollment.effective_date"
          class="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink tabular-nums focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page"
          :disabled="isSaving"
          :aria-invalid="Boolean(dateError)"
          :aria-describedby="dateError ? DATE_ERROR_ID : undefined"
        />
        <p v-if="dateError" :id="DATE_ERROR_ID" class="mt-1 text-xs text-danger">{{ dateError }}</p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'End enrollment' }}
      </button>
    </template>
  </Modal>
</template>
