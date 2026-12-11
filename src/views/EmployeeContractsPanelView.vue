<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Upload } from '@lucide/vue'
import EmployeeFileList from '@/components/EmployeeFileList.vue'
import EmploymentContractFormFields from '@/components/EmploymentContractFormFields.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import {
  createEmploymentContract,
  deleteEmploymentContract,
  fetchEmploymentContracts,
} from '@/services/employmentContractService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchAllPositions } from '@/services/positionService.js'
import { EMPLOYMENT_CONTRACT_COLUMNS, buildContractDeleteMessage } from '@/utils/employeeFileDisplay.js'
import {
  buildEmploymentContractForm,
  createEmploymentContractForm,
  findEmploymentContractErrors,
} from '@/utils/employmentContractForm.js'
import { readRequirementFieldErrors } from '@/utils/studentRequirementForm.js'

const FORM_ID = 'employment-contract-form'
const UPLOAD_TITLE = 'Add contract'
const DELETE_TITLE = 'Delete contract'
const EMPTY_TEXT = 'No contracts uploaded yet.'

const LOAD_FAILED_MESSAGE = 'Could not load the contracts.'
const POSITIONS_FAILED_MESSAGE = 'Could not load the positions.'
const UPLOAD_FAILED_MESSAGE = 'Could not save the contract.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const UPLOAD_SUCCESS_MESSAGE = 'Contract added.'
const DELETE_SUCCESS_MESSAGE = 'Contract deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the contract.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isDownloadBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['download'])

const contracts = ref([])
const positionOptions = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const formValues = ref(createEmploymentContractForm())
const fieldErrors = ref({})
const isSaving = ref(false)
const deletingContract = ref(null)
const isDeleting = ref(false)
let listRequestId = 0

const toast = useToast()

const isDeleteConfirmOpen = computed(() => deletingContract.value !== null)
const deleteMessage = computed(() => buildContractDeleteMessage(deletingContract.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadContracts() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchEmploymentContracts(props.employeeId)
    if (requestId !== listRequestId) return
    contracts.value = listResponse?.contracts ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function loadPositions() {
  try {
    const positionResponse = await fetchAllPositions({ status: 'active' })
    const positionList = positionResponse?.positions ?? []
    positionOptions.value = positionList.map((position) => ({ value: String(position.id), label: position.title }))
  } catch (error) {
    toastRequestError(error, POSITIONS_FAILED_MESSAGE)
  }
}

function openUpload() {
  formValues.value = createEmploymentContractForm()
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

async function saveContract() {
  if (isSaving.value) return
  fieldErrors.value = findEmploymentContractErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await createEmploymentContract(props.employeeId, buildEmploymentContractForm(formValues.value))
    toast.success(UPLOAD_SUCCESS_MESSAGE)
    isFormOpen.value = false
    loadContracts()
  } catch (error) {
    applyUploadError(error)
  } finally {
    isSaving.value = false
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingContract.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingContract.value) return
  isDeleting.value = true
  try {
    await deleteEmploymentContract(deletingContract.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingContract.value = null
    loadContracts()
  }
}

watch(() => props.employeeId, loadContracts)
onMounted(() => {
  loadPositions()
  loadContracts()
})
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Contracts</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openUpload">
        <Upload :size="16" aria-hidden="true" />
        Add contract
      </button>
    </div>
    <EmployeeFileList
      :rows="contracts"
      :columns="EMPLOYMENT_CONTRACT_COLUMNS"
      :empty-text="EMPTY_TEXT"
      :is-busy="isDownloadBusy"
      :is-loading="isLoading"
      @download="emit('download', $event)"
      @delete="deletingContract = $event"
    />
  </div>

  <Modal :is-open="isFormOpen" :title="UPLOAD_TITLE" @close="closeUpload">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveContract">
      <EmploymentContractFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :position-options="positionOptions"
        :is-disabled="isSaving"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeUpload">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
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
