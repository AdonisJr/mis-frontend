<script setup>
import { ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchLinkableUsers, linkEmployeeUser } from '@/services/hrEmployeeService.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const FORM_ID = 'employee-link-user-form'
const MODAL_TITLE = 'Link login'
const SELECT_ID = 'employee-link-user-id'
const ERROR_ID = 'employee-link-user-id-error'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const LOAD_FAILED_MESSAGE = 'Could not load the available logins.'
const SAVE_FAILED_MESSAGE = 'Could not link the login.'
const CHOOSE_MESSAGE = 'Choose a login to link.'
const SUCCESS_MESSAGE = 'Login linked.'
const EMPTY_TEXT = 'No unlinked staff logins are available.'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employee: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const users = ref([])
const selectedUserId = ref('')
const errorMessage = ref('')
const isLoading = ref(false)
const isSaving = ref(false)
let usersRequestId = 0

const toast = useToast()

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadUsers() {
  const requestId = ++usersRequestId
  isLoading.value = true
  try {
    const userResponse = await fetchLinkableUsers()
    if (requestId !== usersRequestId) return
    users.value = userResponse?.users ?? []
  } catch (error) {
    if (requestId !== usersRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === usersRequestId) isLoading.value = false
  }
}

function resetModal() {
  selectedUserId.value = ''
  errorMessage.value = ''
  users.value = []
  isSaving.value = false
  loadUsers()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applySaveError(error) {
  const status = error.response?.status
  const userErrors = error.response?.data?.errors?.user_id
  if (status === HTTP_UNPROCESSABLE_ENTITY && userErrors) errorMessage.value = userErrors[0]
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  const isRowRefusal = status === HTTP_NOT_FOUND || (status === HTTP_UNPROCESSABLE_ENTITY && !userErrors)
  if (!isRowRefusal) return
  // the employee changed elsewhere: refresh the page behind the modal
  emit('saved')
  emit('close')
}

async function saveLink() {
  if (isSaving.value) return
  const userId = toRecordId(selectedUserId.value)
  errorMessage.value = userId === null ? CHOOSE_MESSAGE : ''
  if (userId === null) return
  isSaving.value = true
  try {
    await linkEmployeeUser(props.employee.id, userId)
    toast.success(SUCCESS_MESSAGE)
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
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveLink">
      <p class="text-sm text-ink">{{ formatEmployeeName(employee) }}</p>
      <div>
        <label :for="SELECT_ID" class="mb-1 block text-sm font-semibold text-ink">Login</label>
        <select
          :id="SELECT_ID"
          v-model="selectedUserId"
          :class="INPUT_CLASS"
          :disabled="isSaving || isLoading"
          :aria-invalid="Boolean(errorMessage)"
          :aria-describedby="errorMessage ? ERROR_ID : undefined"
        >
          <option value="">Choose…</option>
          <option v-for="user in users" :key="user.id" :value="String(user.id)">{{ user.name }} ({{ user.email }})</option>
        </select>
        <p v-if="!isLoading && users.length === 0" class="mt-1 text-xs text-ink-muted">{{ EMPTY_TEXT }}</p>
        <p v-if="errorMessage" :id="ERROR_ID" class="mt-1 text-xs text-danger">{{ errorMessage }}</p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving || isLoading">
        {{ isSaving ? 'Saving…' : 'Link' }}
      </button>
    </template>
  </Modal>
</template>
