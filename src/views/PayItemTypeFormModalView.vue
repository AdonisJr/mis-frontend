<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import PayItemTypeFormFields from '@/components/PayItemTypeFormFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createPayItemType, fetchAccountOptions, updatePayItemType } from '@/services/payItemTypeService.js'
import { formatAccountLabel, listAccountOptionsForKind } from '@/utils/payItemTypeDisplay.js'
import {
  applyKindChange,
  buildFormFromPayItemType,
  buildPayItemTypePayload,
  createEmptyPayItemTypeForm,
  findPayItemTypeFormErrors,
} from '@/utils/payItemTypeForm.js'

const FORM_ID = 'pay-item-type-form'
const ADD_TITLE = 'Add pay item type'
const EDIT_TITLE = 'Edit pay item type'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not save the pay item type.'
const ACCOUNTS_FAILED_MESSAGE = 'Could not load the GL accounts.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Pay item type added.'
const UPDATE_SUCCESS_MESSAGE = 'Pay item type updated.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  record: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const formValues = ref(createEmptyPayItemTypeForm())
const fieldErrors = ref({})
const accounts = ref([])
const isSaving = ref(false)
let accountsRequestId = 0

const toast = useToast()

const isCreating = computed(() => props.record === null)
const formTitle = computed(() => (isCreating.value ? ADD_TITLE : EDIT_TITLE))
// the record's own account stays selectable even when the active list no longer holds it
const accountChoices = computed(() => {
  const listedOptions = listAccountOptionsForKind(accounts.value, formValues.value.kind)
  const ownAccount = props.record?.account
  const isOwnAccountKind = props.record?.kind === formValues.value.kind
  if (!ownAccount || !isOwnAccountKind) return listedOptions
  if (listedOptions.some((option) => option.value === String(ownAccount.id))) return listedOptions
  return [...listedOptions, { value: String(ownAccount.id), label: formatAccountLabel(ownAccount) }]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadAccounts() {
  const requestId = ++accountsRequestId
  try {
    const optionResponse = await fetchAccountOptions()
    if (requestId !== accountsRequestId) return
    accounts.value = optionResponse?.account_options ?? []
  } catch (error) {
    if (requestId !== accountsRequestId) return
    accounts.value = []
    toastRequestError(error, ACCOUNTS_FAILED_MESSAGE)
  }
}

function resetModal() {
  formValues.value = buildFormFromPayItemType(props.record)
  fieldErrors.value = {}
  isSaving.value = false
  loadAccounts()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function changeKind(nextKind) {
  const nextForm = { ...formValues.value, kind: nextKind }
  formValues.value = applyKindChange(nextForm, listAccountOptionsForKind(accounts.value, nextKind))
}

function submitForm() {
  const payload = buildPayItemTypePayload(formValues.value)
  if (!isCreating.value) return updatePayItemType(props.record.id, payload)
  return createPayItemType(payload)
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) fieldErrors.value = validationErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (status !== HTTP_NOT_FOUND) return
  // the type was deleted elsewhere: refresh the list behind the modal
  emit('saved')
  emit('close')
}

async function saveRecord() {
  if (isSaving.value) return
  fieldErrors.value = findPayItemTypeFormErrors(formValues.value)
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
      <PayItemTypeFormFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        :account-options="accountChoices"
        :is-system="record?.is_system === true"
        :is-used="record?.is_used === true"
        @change-kind="changeKind"
      />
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
