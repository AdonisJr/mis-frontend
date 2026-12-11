<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import PositionFormFields from '@/components/PositionFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createPosition, updatePosition } from '@/services/positionService.js'
import {
  buildPositionPayload,
  buildFormFromPosition,
  createEmptyPositionForm,
  findPositionFormErrors,
} from '@/utils/positionForm.js'

const FORM_ID = 'position-form'
const ADD_TITLE = 'Add position'
const EDIT_TITLE = 'Edit position'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not save the position.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Position added.'
const UPDATE_SUCCESS_MESSAGE = 'Position updated.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  record: { type: Object, default: null },
  departmentOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyPositionForm())
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isCreating = computed(() => props.record === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))
// the current department stays selectable even when it is inactive
const departmentChoices = computed(() => {
  const ownDepartment = props.record?.department
  if (!ownDepartment || props.departmentOptions.some((option) => option.value === String(ownDepartment.id))) {
    return props.departmentOptions
  }
  return [...props.departmentOptions, { value: String(ownDepartment.id), label: ownDepartment.name }]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = buildFormFromPosition(props.record)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function submitForm() {
  const payload = buildPositionPayload(formValues.value)
  if (!isCreating.value) return updatePosition(props.record.id, payload)
  return createPosition(payload)
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (status !== HTTP_NOT_FOUND) return
  // the record was deleted elsewhere: refresh the list behind the modal
  emit('saved')
  emit('close')
}

async function saveRecord() {
  if (isSaving.value) return
  fieldErrors.value = findPositionFormErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    await submitForm()
    toast.success(wasCreating ? CREATE_SUCCESS_MESSAGE : UPDATE_SUCCESS_MESSAGE)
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
  <Modal :is-open="isOpen" :title="formTitle" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveRecord">
      <PositionFormFields v-model="formValues" :field-errors="fieldErrors" :department-options="departmentChoices" :is-disabled="isSaving" />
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
