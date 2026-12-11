<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import ContributionTimingFields from '@/components/ContributionTimingFields.vue'
import SkeletonFormFields from '@/components/SkeletonFormFields.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchContributionTimings, updateContributionTimings } from '@/services/statutoryTableService.js'
import {
  buildTimingForm,
  buildTimingPayload,
  findTimingErrors,
} from '@/utils/statutoryTableForm.js'

const HTTP_UNPROCESSABLE_ENTITY = 422
const PANEL_TITLE = 'Contribution timing'
const SAVE_LABEL = 'Save'
const SAVING_LABEL = 'Saving…'
const SKELETON_FIELD_COUNT = 3
const TIMING_SAVED_MESSAGE = 'Contribution timing saved.'
const TIMING_LOAD_FAILED_MESSAGE = 'Could not load the contribution timing.'
const TIMING_SAVE_FAILED_MESSAGE = 'Could not save the contribution timing.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const toast = useToast()

const timingForm = ref(buildTimingForm([]))
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function updateTimingForm(nextForm) {
  timingForm.value = nextForm
  fieldErrors.value = {}
}

async function loadTimings() {
  isLoading.value = true
  try {
    const timingResponse = await fetchContributionTimings()
    timingForm.value = buildTimingForm(timingResponse?.contribution_timings)
  } catch (error) {
    toastRequestError(error, TIMING_LOAD_FAILED_MESSAGE)
  } finally {
    isLoading.value = false
  }
}

function applySaveError(error) {
  const validationErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) {
    fieldErrors.value = validationErrors
    return
  }
  toastRequestError(error, TIMING_SAVE_FAILED_MESSAGE)
}

async function saveTimings() {
  if (isSaving.value || isLoading.value) return
  fieldErrors.value = findTimingErrors(timingForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    const timingResponse = await updateContributionTimings(buildTimingPayload(timingForm.value))
    timingForm.value = buildTimingForm(timingResponse?.contribution_timings)
    toast.success(TIMING_SAVED_MESSAGE)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

onMounted(loadTimings)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
    </div>
    <SkeletonRegion v-if="isLoading" class="px-4 py-4">
      <SkeletonFormFields :field-count="SKELETON_FIELD_COUNT" />
    </SkeletonRegion>
    <form v-else novalidate class="space-y-4 px-4 py-4" @submit.prevent="saveTimings">
      <ContributionTimingFields
        :model-value="timingForm"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        @update:model-value="updateTimingForm"
      />
      <button type="submit" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? SAVING_LABEL : SAVE_LABEL }}
      </button>
    </form>
  </section>
</template>
