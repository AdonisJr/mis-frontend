<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createApplication, fetchAllJobOpenings } from '@/services/recruitmentService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { formatOpeningTitle } from '@/utils/jobOpeningDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const FORM_ID = 'application-create-form'
const SELECT_ID = 'application-create-opening'
const ERROR_ID = 'application-create-opening-error'
const OPEN_STATUS = 'open'
const OPENING_FIELD_KEYS = Object.freeze(['job_opening_id'])

const OPENINGS_FAILED_MESSAGE = 'Could not load the open job openings.'
const APPLY_FAILED_MESSAGE = 'Could not apply to the opening.'
const CHOOSE_MESSAGE = 'Choose an opening.'
const APPLY_SUCCESS_MESSAGE = 'Application added.'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  applicantId: { type: Number, required: true },
  appliedOpeningIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const openings = ref([])
const selectedOpeningId = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isSaving = ref(false)
let optionsRequestId = 0

const toast = useToast()

const openingOptions = computed(() =>
  openings.value
    .filter((opening) => !props.appliedOpeningIds.includes(opening.id))
    .map((opening) => ({ value: String(opening.id), label: formatOpeningTitle(opening) })),
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadOpenings() {
  const requestId = ++optionsRequestId
  isLoading.value = true
  try {
    const openingResponse = await fetchAllJobOpenings({ status: OPEN_STATUS })
    if (requestId !== optionsRequestId) return
    openings.value = openingResponse?.job_openings ?? []
  } catch (error) {
    if (requestId === optionsRequestId) toastRequestError(error, OPENINGS_FAILED_MESSAGE)
  } finally {
    if (requestId === optionsRequestId) isLoading.value = false
  }
}

function resetModal() {
  selectedOpeningId.value = ''
  errorMessage.value = ''
  isSaving.value = false
  loadOpenings()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function finishStale() {
  emit('saved')
  emit('close')
}

function applyApplyError(error) {
  const routedError = routeValidationError(error, OPENING_FIELD_KEYS)
  errorMessage.value = routedError.fieldErrors.job_opening_id?.[0] ?? ''
  if (routedError.shouldReload) {
    toast.error(routedError.message || APPLY_FAILED_MESSAGE)
    return finishStale()
  }
  if (errorMessage.value === '') toastRequestError(error, APPLY_FAILED_MESSAGE)
}

async function saveApplication() {
  if (isSaving.value) return
  const openingId = toRecordId(selectedOpeningId.value)
  errorMessage.value = openingId === null ? CHOOSE_MESSAGE : ''
  if (openingId === null) return
  isSaving.value = true
  try {
    await createApplication(props.applicantId, openingId)
    toast.success(APPLY_SUCCESS_MESSAGE)
    emit('saved')
    emit('close')
  } catch (error) {
    applyApplyError(error)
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
  <Modal :is-open="isOpen" title="Apply to opening" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveApplication">
      <div>
        <label :for="SELECT_ID" class="mb-1 block text-sm font-semibold text-ink">Open job opening</label>
        <select
          :id="SELECT_ID"
          v-model="selectedOpeningId"
          :class="INPUT_CLASS"
          :disabled="isSaving || isLoading"
          :aria-invalid="errorMessage !== ''"
          :aria-describedby="errorMessage !== '' ? ERROR_ID : undefined"
        >
          <option value="">Choose…</option>
          <option v-for="option in openingOptions" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="errorMessage !== ''" :id="ERROR_ID" class="mt-1 text-xs text-danger">{{ errorMessage }}</p>
        <p v-else-if="!isLoading && openingOptions.length === 0" class="mt-1 text-xs text-ink-muted">No open job openings left to apply to.</p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Applying…' : 'Apply' }}
      </button>
    </template>
  </Modal>
</template>
