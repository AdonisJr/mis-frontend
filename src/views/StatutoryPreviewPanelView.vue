<script setup>
import { ref } from 'vue'
import { useToast } from 'vue-toastification'
import StatutoryPreviewFields from '@/components/StatutoryPreviewFields.vue'
import StatutoryPreviewResult from '@/components/StatutoryPreviewResult.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { previewStatutoryContributions } from '@/services/statutoryTableService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { buildPreviewPayload, createPreviewForm, findPreviewErrors } from '@/utils/statutoryTableForm.js'

const HTTP_UNPROCESSABLE_ENTITY = 422
const PANEL_TITLE = 'Calculator preview'
const COMPUTE_LABEL = 'Compute'
const COMPUTING_LABEL = 'Computing…'
const PREVIEW_FAILED_MESSAGE = 'Could not compute the preview.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const toast = useToast()

const previewForm = ref(createPreviewForm(getManilaTodayIso(new Date())))
const preview = ref(null)
const fieldErrors = ref({})
const isComputing = ref(false)
let previewRequestId = 0

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function updatePreviewForm(nextForm) {
  previewForm.value = nextForm
  preview.value = null
  fieldErrors.value = {}
}

function applyComputeError(error) {
  const validationErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) {
    fieldErrors.value = validationErrors
    return
  }
  toastRequestError(error, PREVIEW_FAILED_MESSAGE)
}

async function computePreview() {
  if (isComputing.value) return
  fieldErrors.value = findPreviewErrors(previewForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  const requestId = ++previewRequestId
  isComputing.value = true
  try {
    const previewResponse = await previewStatutoryContributions(buildPreviewPayload(previewForm.value))
    if (requestId !== previewRequestId) return
    preview.value = previewResponse?.preview ?? null
  } catch (error) {
    if (requestId !== previewRequestId) return
    applyComputeError(error)
  } finally {
    if (requestId === previewRequestId) isComputing.value = false
  }
}
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
    </div>
    <form novalidate class="space-y-4 px-4 py-4" @submit.prevent="computePreview">
      <StatutoryPreviewFields
        :model-value="previewForm"
        :field-errors="fieldErrors"
        :is-disabled="isComputing"
        @update:model-value="updatePreviewForm"
      />
      <button type="submit" :class="PRIMARY_BUTTON_CLASS" :disabled="isComputing">
        {{ isComputing ? COMPUTING_LABEL : COMPUTE_LABEL }}
      </button>
      <StatutoryPreviewResult :preview="preview" />
    </form>
  </section>
</template>
