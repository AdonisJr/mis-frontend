<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import EmployerProfileFormFields from '@/components/EmployerProfileFormFields.vue'
import { fetchEmployerProfile, updateEmployerProfile } from '@/services/employerProfileService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  buildEmployerProfilePayload,
  createEmployerProfileForm,
  findEmployerProfileErrors,
} from '@/utils/employerProfileForm.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const HTTP_UNPROCESSABLE = 422
const PANEL_TITLE = 'Employer profile'
const PANEL_NOTE = 'These details print on every government report and BIR form.'
const INCOMPLETE_NOTE =
  'The profile is incomplete. Reports print blank employer details until every field except ZIP code is saved.'
const LOAD_FAILED_MESSAGE = 'Could not load the employer profile.'
const SAVE_FAILED_MESSAGE = 'Could not save the employer profile.'
const SAVED_MESSAGE = 'Employer profile saved.'
const SAVE_LABEL = 'Save'
const SAVING_LABEL = 'Saving…'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const toast = useToast()

const employerProfile = ref(null)
const profileForm = ref(createEmployerProfileForm(null))
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
let profileRequestId = 0

const isIncomplete = computed(() => employerProfile.value !== null && employerProfile.value.is_complete !== true)
const saveButtonLabel = computed(() => (isSaving.value ? SAVING_LABEL : SAVE_LABEL))
// the seeded row already has timestamps, so only a saved row (updated_by set) counts as saved
const lastSavedText = computed(() => {
  const savedBy = employerProfile.value?.updated_by
  if (!savedBy) return ''
  return `Last saved by ${savedBy.name}, ${formatManilaTimestamp(employerProfile.value.updated_at)}`
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyProfile(profileResponse) {
  employerProfile.value = profileResponse?.employer_profile ?? null
  profileForm.value = createEmployerProfileForm(employerProfile.value)
}

async function loadProfile() {
  const requestId = ++profileRequestId
  isLoading.value = true
  try {
    const profileResponse = await fetchEmployerProfile()
    if (requestId !== profileRequestId) return
    applyProfile(profileResponse)
  } catch (error) {
    if (requestId !== profileRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === profileRequestId) isLoading.value = false
  }
}

function showSaveError(error) {
  if (error.response?.status !== HTTP_UNPROCESSABLE) {
    toastRequestError(error, SAVE_FAILED_MESSAGE)
    return
  }
  fieldErrors.value = error.response.data?.errors ?? {}
  toast.error(error.response.data?.message ?? SAVE_FAILED_MESSAGE)
}

async function saveProfile() {
  if (isSaving.value) return
  fieldErrors.value = findEmployerProfileErrors(profileForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    const profileResponse = await updateEmployerProfile(buildEmployerProfilePayload(profileForm.value))
    applyProfile(profileResponse)
    toast.success(SAVED_MESSAGE)
  } catch (error) {
    showSaveError(error)
  } finally {
    isSaving.value = false
  }
}

onMounted(loadProfile)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <p class="text-xs text-ink-muted">{{ PANEL_NOTE }}</p>
    </div>
    <p v-if="isIncomplete" class="border-b border-line bg-warning-soft px-4 py-2 text-sm text-warning">{{ INCOMPLETE_NOTE }}</p>
    <form class="space-y-4 px-4 py-4" :aria-busy="isLoading" @submit.prevent="saveProfile">
      <EmployerProfileFormFields v-model="profileForm" :field-errors="fieldErrors" :is-disabled="isLoading || isSaving" />
      <div class="flex flex-wrap items-center gap-3">
        <button type="submit" :class="PRIMARY_BUTTON_CLASS" :disabled="isLoading || isSaving">{{ saveButtonLabel }}</button>
        <p v-if="lastSavedText" class="text-xs text-ink-muted">{{ lastSavedText }}</p>
      </div>
    </form>
  </section>
</template>
