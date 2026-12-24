<script setup>
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import StaffPasswordFields from '@/components/StaffPasswordFields.vue'
import { LOGIN_ROUTE_NAME, ROOT_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { useAuthStore } from '@/stores/authStore.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import {
  buildStaffPasswordPayload,
  createEmptyStaffPasswordForm,
  findStaffPasswordFormErrors,
} from '@/utils/staffPasswordForm.js'

const HTTP_UNPROCESSABLE_ENTITY = 422
const PAGE_TITLE = 'Change password'
const FORCED_TEXT = 'Your account uses a temporary password. Choose a new password to continue.'
const VOLUNTARY_TEXT = 'Choose a new password for your account.'
const BACK_LABEL = 'Back'
const FORM_ID = 'change-password-form'
const SAVE_FAILED_MESSAGE = 'Could not change the password.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const SAVE_SUCCESS_MESSAGE = 'Password changed.'
const LOGOUT_SUCCESS_MESSAGE = 'Logged out.'
const LOGOUT_FAILED_MESSAGE = 'Could not reach the server; you have been logged out on this device.'
const LINK_CLASS =
  'rounded-md text-sm font-semibold text-accent underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-accent px-3 py-2 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const formValues = ref(createEmptyStaffPasswordForm())
const fieldErrors = ref({})
const isSaving = ref(false)
const isLoggingOut = ref(false)

const authStore = useAuthStore()
const selfProfileStore = useSelfProfileStore()
const router = useRouter()
const toast = useToast()

const isForced = computed(() => authStore.mustChangePassword)
const introText = computed(() => (isForced.value ? FORCED_TEXT : VOLUNTARY_TEXT))
const isBusy = computed(() => isSaving.value || isLoggingOut.value)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors
  if (!isInvalid) return toastRequestError(error, SAVE_FAILED_MESSAGE)
  fieldErrors.value = validationErrors
  toast.error(INVALID_FIELDS_MESSAGE)
}

async function savePassword() {
  if (isBusy.value) return
  fieldErrors.value = findStaffPasswordFormErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(INVALID_FIELDS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    await authStore.changePassword(buildStaffPasswordPayload(formValues.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    router.push({ name: ROOT_ROUTE_NAME })
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

async function logOut() {
  if (isBusy.value) return
  isLoggingOut.value = true
  try {
    await authStore.logout()
    toast.success(LOGOUT_SUCCESS_MESSAGE)
  } catch {
    toast.error(LOGOUT_FAILED_MESSAGE)
  } finally {
    isLoggingOut.value = false
    selfProfileStore.clearProfile()
    router.push({ name: LOGIN_ROUTE_NAME })
  }
}
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-page px-4 py-10 text-ink">
    <div class="w-full max-w-sm rounded-lg border border-line bg-surface p-6">
      <h1 class="font-display text-xl font-semibold text-ink">{{ PAGE_TITLE }}</h1>
      <p class="mt-1 text-sm text-ink-muted">{{ introText }}</p>
      <form :id="FORM_ID" novalidate class="mt-6 space-y-4" @submit.prevent="savePassword">
        <StaffPasswordFields v-model="formValues" :field-errors="fieldErrors" :is-disabled="isBusy" />
        <button type="submit" :class="PRIMARY_BUTTON_CLASS" class="w-full" :disabled="isBusy">
          {{ isSaving ? 'Saving…' : 'Save password' }}
        </button>
      </form>
      <div class="mt-4 flex items-center justify-between gap-3">
        <RouterLink v-if="!isForced" :to="{ name: ROOT_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="logOut">
          {{ isLoggingOut ? 'Logging out…' : 'Log out' }}
        </button>
      </div>
    </div>
  </main>
</template>
