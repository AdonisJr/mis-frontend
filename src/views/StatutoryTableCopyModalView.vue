<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import StatutoryVersionHeaderFields from '@/components/StatutoryVersionHeaderFields.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createStatutoryTable } from '@/services/statutoryTableService.js'
import { formatEffectivePeriod, getAgencyLabel } from '@/utils/statutoryTableDisplay.js'
import { buildCopyPayload, createCopyForm, findCopyFormErrors } from '@/utils/statutoryTableForm.js'

const HTTP_UNPROCESSABLE_ENTITY = 422
const COPY_TITLE = 'Copy as new version'
const COPY_FORM_ID = 'statutory-table-copy-form'
const COPY_SUCCESS_MESSAGE = 'Draft created with the copied rows. Edit them, then save.'
const COPY_FAILED_MESSAGE = 'Could not create the new version.'
const SOURCE_ID_ERROR_KEY = 'copy_from_version_id'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  sourceVersion: { type: Object, default: null },
})

const emit = defineEmits(['close', 'created'])

const toast = useToast()

const copyForm = ref(createCopyForm(null))
const fieldErrors = ref({})
const isSaving = ref(false)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  copyForm.value = createCopyForm(props.sourceVersion)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function updateCopyForm(nextForm) {
  copyForm.value = nextForm
  fieldErrors.value = {}
}

function applyCopyError(error) {
  const validationErrors = error.response?.data?.errors
  if (error.response?.status !== HTTP_UNPROCESSABLE_ENTITY || !validationErrors) {
    toastRequestError(error, COPY_FAILED_MESSAGE)
    return
  }
  fieldErrors.value = validationErrors
  const sourceMessage = validationErrors[SOURCE_ID_ERROR_KEY]?.[0]
  if (sourceMessage) toast.error(sourceMessage)
}

async function submitCopy() {
  if (isSaving.value || !props.sourceVersion) return
  fieldErrors.value = findCopyFormErrors(copyForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    const copyResponse = await createStatutoryTable(buildCopyPayload(props.sourceVersion, copyForm.value))
    toast.success(COPY_SUCCESS_MESSAGE)
    emit('created', copyResponse?.statutory_table)
  } catch (error) {
    applyCopyError(error)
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
  <Modal :is-open="isOpen" :title="COPY_TITLE" @close="closeModal">
    <form :id="COPY_FORM_ID" novalidate class="space-y-4" @submit.prevent="submitCopy">
      <p v-if="sourceVersion" class="text-sm text-ink">
        Copy from: <span class="font-semibold">{{ getAgencyLabel(sourceVersion.agency) }} {{ formatEffectivePeriod(sourceVersion) }}</span>
      </p>
      <StatutoryVersionHeaderFields
        :model-value="copyForm"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        @update:model-value="updateCopyForm"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="COPY_FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Creating…' : 'Create draft' }}
      </button>
    </template>
  </Modal>
</template>
