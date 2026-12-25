<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { copyReviewTemplate } from '@/services/performanceService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { buildCopyName } from '@/utils/reviewTemplateDisplay.js'
import { COPY_FIELD_KEYS, COPY_NAME_MAX_LENGTH, findCopyErrors } from '@/utils/reviewTemplateForm.js'

const FORM_ID = 'review-template-copy-form'
const NAME_ID = 'review-template-copy-name'
const COPY_SUCCESS_MESSAGE = 'Template copied.'
const COPY_FAILED_MESSAGE = 'Could not copy the template.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  template: { type: Object, default: null },
})

const emit = defineEmits(['close', 'copied'])

const copyForm = ref({ name: '' })
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isOpen = computed(() => props.template !== null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function applyCopyError(error) {
  const routedError = routeValidationError(error, COPY_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) return toast.error(routedError.message || COPY_FAILED_MESSAGE)
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, COPY_FAILED_MESSAGE)
}

async function saveCopy() {
  if (isSaving.value || props.template === null) return
  fieldErrors.value = findCopyErrors(copyForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  isSaving.value = true
  try {
    const copyResponse = await copyReviewTemplate(props.template.id, copyForm.value.name.trim())
    toast.success(COPY_SUCCESS_MESSAGE)
    emit('copied', copyResponse?.review_template ?? null)
  } catch (error) {
    applyCopyError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.template,
  (nextTemplate) => {
    if (nextTemplate === null) return
    copyForm.value = { name: buildCopyName(nextTemplate) }
    fieldErrors.value = {}
  },
)
</script>

<template>
  <Modal :is-open="isOpen" title="Copy template" @close="closeModal">
    <form :id="FORM_ID" novalidate @submit.prevent="saveCopy">
      <label :for="NAME_ID" class="mb-1 block text-sm font-semibold text-ink">Name of the copy</label>
      <input
        :id="NAME_ID"
        v-model="copyForm.name"
        type="text"
        :maxlength="COPY_NAME_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isSaving"
        :aria-invalid="Boolean(fieldErrors.name)"
      />
      <p v-if="fieldErrors.name" class="mt-1 text-xs text-danger">{{ fieldErrors.name[0] }}</p>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Copying…' : 'Copy' }}
      </button>
    </template>
  </Modal>
</template>
