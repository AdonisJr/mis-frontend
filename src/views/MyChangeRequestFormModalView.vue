<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ChangeRequestFormFields from '@/components/ChangeRequestFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createMyChangeRequest } from '@/services/meService.js'
import {
  buildChangeRequestPayload,
  createChangeRequestForm,
  findChangeRequestFormErrors,
  mapChangeRequestErrors,
} from '@/utils/changeRequestForm.js'

const FORM_ID = 'my-change-request-form'
const MODAL_TITLE = 'Request a change'
const HTTP_UNPROCESSABLE_ENTITY = 422

const SAVE_FAILED_MESSAGE = 'Could not send the change request.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Change request sent to HR.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  profile: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createChangeRequestForm(null))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = createChangeRequestForm(props.profile)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors
  if (!isInvalid) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = mapChangeRequestErrors(validationErrors)
  toast.error(INVALID_FIELDS_MESSAGE)
}

async function saveChangeRequest() {
  if (isSaving.value) return
  fieldErrors.value = findChangeRequestFormErrors(formValues.value, props.profile)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createMyChangeRequest(buildChangeRequestPayload(formValues.value, props.profile))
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
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveChangeRequest">
      <ChangeRequestFormFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isSaving" />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Sending…' : 'Send request' }}
      </button>
    </template>
  </Modal>
</template>
