<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import OnboardingTemplateItemsEditor from '@/components/OnboardingTemplateItemsEditor.vue'
import Modal from '@/components/modal/Modal.vue'
import { fetchAllHrDocumentTypes } from '@/services/hrDocumentTypeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createOnboardingTemplate, updateOnboardingTemplate } from '@/services/onboardingService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  TEMPLATE_FIELD_KEYS,
  TEMPLATE_NAME_MAX_LENGTH,
  addTemplateItem,
  buildFormFromTemplate,
  buildOnboardingTemplatePayload,
  findOnboardingTemplateErrors,
  removeTemplateItem,
} from '@/utils/onboardingTemplateForm.js'

const FORM_ID = 'onboarding-template-form'
const NAME_ID = 'onboarding-template-name'
const NAME_ERROR_ID = 'onboarding-template-name-error'
const ACTIVE_STATUS = 'active'
const HTTP_NOT_FOUND = 404

const TYPES_FAILED_MESSAGE = 'Could not load the document types.'
const SAVE_FAILED_MESSAGE = 'Could not save the template.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Template added.'
const UPDATE_SUCCESS_MESSAGE = 'Template updated.'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  template: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(buildFormFromTemplate(null))
const fieldErrors = ref({})
const documentTypes = ref([])
const isSaving = ref(false)
let typesRequestId = 0

const toast = useToast()

const isCreating = computed(() => props.template === null)
const formTitle = computed(() => (isCreating.value ? 'Add template' : 'Edit template'))
const documentTypeOptions = computed(() =>
  documentTypes.value.map((documentType) => ({ value: String(documentType.id), label: documentType.name })),
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDocumentTypes() {
  const requestId = ++typesRequestId
  try {
    const typeResponse = await fetchAllHrDocumentTypes({ status: ACTIVE_STATUS })
    if (requestId !== typesRequestId) return
    documentTypes.value = typeResponse?.document_types ?? []
  } catch (error) {
    if (requestId === typesRequestId) toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

function resetModal() {
  formValues.value = buildFormFromTemplate(props.template)
  fieldErrors.value = {}
  isSaving.value = false
  loadDocumentTypes()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function updateName(nextName) {
  formValues.value = { ...formValues.value, name: nextName }
}

function updateItem(itemChange) {
  const nextItems = formValues.value.items.map((item, index) =>
    index === itemChange.itemIndex ? { ...item, ...itemChange.itemPatch } : item,
  )
  formValues.value = { ...formValues.value, items: nextItems }
}

function submitTemplate() {
  const templatePayload = buildOnboardingTemplatePayload(formValues.value)
  if (!isCreating.value) return updateOnboardingTemplate(props.template.id, templatePayload)
  return createOnboardingTemplate(templatePayload)
}

function finishStale() {
  emit('saved')
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, TEMPLATE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_NOT_FOUND) finishStale()
}

async function saveTemplate() {
  if (isSaving.value) return
  fieldErrors.value = findOnboardingTemplateErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    await submitTemplate()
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
  <Modal :is-open="isOpen" :title="formTitle" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveTemplate">
      <div>
        <label :for="NAME_ID" class="mb-1 block text-sm font-semibold text-ink">Name</label>
        <input
          :id="NAME_ID"
          type="text"
          :maxlength="TEMPLATE_NAME_MAX_LENGTH"
          :value="formValues.name"
          :class="INPUT_CLASS"
          :disabled="isSaving"
          :aria-invalid="Boolean(fieldErrors.name)"
          :aria-describedby="fieldErrors.name ? NAME_ERROR_ID : undefined"
          @input="updateName($event.target.value)"
        />
        <p v-if="fieldErrors.name" :id="NAME_ERROR_ID" class="mt-1 text-xs text-danger">{{ fieldErrors.name[0] }}</p>
      </div>
      <OnboardingTemplateItemsEditor
        :items="formValues.items"
        :field-errors="fieldErrors"
        :document-type-options="documentTypeOptions"
        :is-disabled="isSaving"
        @update:item="updateItem"
        @add="formValues = addTemplateItem(formValues)"
        @remove="formValues = removeTemplateItem(formValues, $event)"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
