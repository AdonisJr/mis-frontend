<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Upload } from '@lucide/vue'
import EmployeeDocumentFormFields from '@/components/EmployeeDocumentFormFields.vue'
import EmployeeFileList from '@/components/EmployeeFileList.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import {
  deleteEmployeeDocument,
  fetchEmployeeDocuments,
  uploadEmployeeDocument,
} from '@/services/employeeDocumentService.js'
import { fetchAllHrDocumentTypes } from '@/services/hrDocumentTypeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  buildEmployeeDocumentForm,
  createEmployeeDocumentForm,
  findEmployeeDocumentErrors,
} from '@/utils/employeeDocumentForm.js'
import { EMPLOYEE_DOCUMENT_COLUMNS, buildDocumentDeleteMessage } from '@/utils/employeeFileDisplay.js'
import { readRequirementFieldErrors } from '@/utils/studentRequirementForm.js'

const FORM_ID = 'employee-document-form'
const UPLOAD_TITLE = 'Upload document'
const DELETE_TITLE = 'Delete document'
const EMPTY_TEXT = 'No documents uploaded yet.'

const LOAD_FAILED_MESSAGE = 'Could not load the documents.'
const TYPES_FAILED_MESSAGE = 'Could not load the document types.'
const UPLOAD_FAILED_MESSAGE = 'Could not upload the document.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const UPLOAD_SUCCESS_MESSAGE = 'Document uploaded.'
const DELETE_SUCCESS_MESSAGE = 'Document deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the document.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isDownloadBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['download'])

const documents = ref([])
const documentTypeOptions = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const formValues = ref(createEmployeeDocumentForm())
const fieldErrors = ref({})
const isSaving = ref(false)
const deletingDocument = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const isDeleteConfirmOpen = computed(() => deletingDocument.value !== null)
const deleteMessage = computed(() => buildDocumentDeleteMessage(deletingDocument.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDocuments() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchEmployeeDocuments(props.employeeId)
    if (requestId !== listRequestId) return
    documents.value = listResponse?.documents ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function loadDocumentTypes() {
  try {
    const typeResponse = await fetchAllHrDocumentTypes({ status: 'active' })
    const typeList = typeResponse?.document_types ?? []
    documentTypeOptions.value = typeList.map((documentType) => ({ value: String(documentType.id), label: documentType.name }))
  } catch (error) {
    toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

function openUpload() {
  formValues.value = createEmployeeDocumentForm()
  fieldErrors.value = {}
  isFormOpen.value = true
}

function closeUpload() {
  if (isSaving.value) return
  isFormOpen.value = false
}

function applyUploadError(error) {
  const validationErrors = readRequirementFieldErrors(error)
  if (validationErrors !== null) fieldErrors.value = validationErrors
  toastRequestError(error, UPLOAD_FAILED_MESSAGE)
}

async function saveDocument() {
  if (isSaving.value) return
  fieldErrors.value = findEmployeeDocumentErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await uploadEmployeeDocument(props.employeeId, buildEmployeeDocumentForm(formValues.value))
    toast.success(UPLOAD_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadDocuments()
  } catch (error) {
    applyUploadError(error)
  } finally {
    isSaving.value = false
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingDocument.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingDocument.value) return
  isDeleting.value = true
  try {
    await deleteEmployeeDocument(deletingDocument.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingDocument.value = null
    loadDocuments()
  }
}

watch(() => props.employeeId, loadDocuments)
onMounted(() => {
  loadDocumentTypes()
  loadDocuments()
})
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Documents</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openUpload">
        <Upload :size="16" aria-hidden="true" />
        Upload
      </button>
    </div>
    <EmployeeFileList
      :rows="documents"
      :columns="EMPLOYEE_DOCUMENT_COLUMNS"
      :empty-text="EMPTY_TEXT"
      :is-busy="isDownloadBusy"
      :is-loading="isLoading"
      @download="emit('download', $event)"
      @delete="deletingDocument = $event"
    />
  </div>

  <Modal :is-open="isFormOpen" :title="UPLOAD_TITLE" @close="closeUpload">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveDocument">
      <EmployeeDocumentFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :document-type-options="documentTypeOptions"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeUpload">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Uploading…' : 'Upload' }}
      </button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="isDeleteConfirmOpen"
    :title="DELETE_TITLE"
    :message="deleteMessage"
    confirm-label="Delete"
    is-destructive
    :is-loading="isDeleting"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
