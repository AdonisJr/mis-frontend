<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import EmployeeLoginFields from '@/components/EmployeeLoginFields.vue'
import Modal from '@/components/modal/Modal.vue'
import { LOGIN_ROLE_GRANTER_ROLES } from '@/routeRoles.js'
import { createEmployeeLogin } from '@/services/hrEmployeeService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { useAuthStore } from '@/stores/authStore.js'
import {
  buildEmployeeLoginPayload,
  createEmployeeLoginForm,
  findEmployeeLoginEmailErrors,
  findEmployeeLoginRoleErrors,
  mapEmployeeLoginErrors,
} from '@/utils/employeeLoginForm.js'
import { EMPLOYEE_ROLE_OPTIONS } from '@/utils/employeeForm.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'

const FORM_ID = 'employee-create-login-form'
const MODAL_TITLE = 'Create login'
const HTTP_UNPROCESSABLE_ENTITY = 422
const HTTP_NOT_FOUND = 404

const SAVE_FAILED_MESSAGE = 'Could not create the login.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const COPIED_MESSAGE = 'Password copied.'
const COPY_FAILED_MESSAGE = 'Could not copy. Select the password and copy it by hand.'
const REVEAL_NOTE = 'Shown only once. The employee must change it at first sign-in.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  employee: { type: Object, default: null },
})

const emit = defineEmits(['close', 'created'])

const formValues = ref(createEmployeeLoginForm(null))
const fieldErrors = ref({})
const createdLogin = ref(null)
const isSaving = ref(false)

const authStore = useAuthStore()
const toast = useToast()

const canGrantRoles = computed(() => authStore.hasAnyRole(LOGIN_ROLE_GRANTER_ROLES))
const isRevealing = computed(() => createdLogin.value !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = createEmployeeLoginForm(props.employee)
  fieldErrors.value = {}
  createdLogin.value = null
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  if (isRevealing.value) {
    finishReveal()
    return
  }
  emit('close')
}

function finishReveal() {
  createdLogin.value = null
  emit('created')
}

function applySaveError(error) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) {
    fieldErrors.value = mapEmployeeLoginErrors(validationErrors)
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  const isRowRefusal = status === HTTP_NOT_FOUND || status === HTTP_UNPROCESSABLE_ENTITY
  if (!isRowRefusal) return
  // the employee changed elsewhere: refresh the page behind the modal
  emit('created')
}

function findFormErrors() {
  return {
    ...findEmployeeLoginEmailErrors(formValues.value, props.employee),
    ...findEmployeeLoginRoleErrors(formValues.value, canGrantRoles.value),
  }
}

async function saveLogin() {
  if (isSaving.value) return
  fieldErrors.value = findFormErrors()
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const loginResponse = await createEmployeeLogin(props.employee.id, buildEmployeeLoginPayload(formValues.value, canGrantRoles.value))
    createdLogin.value = { email: loginResponse?.employee?.user?.email ?? formValues.value.email, password: loginResponse?.temporary_password ?? '' }
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

async function copyPassword() {
  try {
    await navigator.clipboard.writeText(createdLogin.value.password)
    toast.success(COPIED_MESSAGE)
  } catch {
    toast.error(COPY_FAILED_MESSAGE)
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen) resetModal()
  },
)

// the one-time password lives only in this ref
onBeforeUnmount(() => {
  createdLogin.value = null
})
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" @close="closeModal">
    <div v-if="isRevealing" class="space-y-3">
      <p class="text-sm text-ink">{{ formatEmployeeName(employee) }}</p>
      <dl class="space-y-2 text-sm">
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Email</dt>
          <dd class="text-ink">{{ createdLogin.email }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">Temporary password</dt>
          <dd class="select-all font-mono text-base font-bold text-ink">{{ createdLogin.password }}</dd>
        </div>
      </dl>
      <p class="rounded-md bg-warning-soft px-3 py-2 text-sm text-warning" role="status">{{ REVEAL_NOTE }}</p>
    </div>
    <form v-else :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveLogin">
      <p class="text-sm text-ink">{{ formatEmployeeName(employee) }}</p>
      <EmployeeLoginFields
        v-model="formValues"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        :role-options="EMPLOYEE_ROLE_OPTIONS"
        :can-grant-roles="canGrantRoles"
      />
    </form>
    <template #footer>
      <template v-if="isRevealing">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="copyPassword">Copy password</button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="finishReveal">Done</button>
      </template>
      <template v-else>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
          Cancel
        </button>
        <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
          {{ isSaving ? 'Creating…' : 'Create login' }}
        </button>
      </template>
    </template>
  </Modal>
</template>
