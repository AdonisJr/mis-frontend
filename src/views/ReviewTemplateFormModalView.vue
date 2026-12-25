<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ReviewTemplateSectionsEditor from '@/components/ReviewTemplateSectionsEditor.vue'
import WeightTotalIndicator from '@/components/WeightTotalIndicator.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createReviewTemplate, updateReviewTemplate } from '@/services/performanceService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { computeWeightTotal } from '@/utils/performanceScore.js'
import {
  APPLIES_TO_MAX_LENGTH,
  REVIEW_TEMPLATE_FIELD_KEYS,
  SCALE_LABEL_MAX_LENGTH,
  TEMPLATE_NAME_MAX_LENGTH,
  addTemplateSection,
  buildFormFromReviewTemplate,
  buildReviewTemplatePayload,
  findReviewTemplateErrors,
  listFormWeights,
  removeTemplateSection,
} from '@/utils/reviewTemplateForm.js'

const FORM_ID = 'review-template-form'
const HTTP_NOT_FOUND = 404
const SAVE_FAILED_MESSAGE = 'Could not save the template.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Template added.'
const UPDATE_SUCCESS_MESSAGE = 'Template updated.'
const FROZEN_NOTE = 'This template is frozen because a review cycle uses it. Copy it to change it.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const ERROR_CLASS = 'mt-1 text-xs text-danger'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  template: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'copy', 'stale'])

const formValues = ref(buildFormFromReviewTemplate(null))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const isCreating = computed(() => props.template === null)
const isFrozen = computed(() => props.template?.is_frozen === true)
const isFormDisabled = computed(() => isSaving.value || isFrozen.value)
const weightTotal = computed(() => computeWeightTotal(listFormWeights(formValues.value)))
const formTitle = computed(() => {
  if (isFrozen.value) return 'View template (frozen)'
  return isCreating.value ? 'Add review template' : 'Edit review template'
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getFieldError(fieldKey) {
  return fieldErrors.value[fieldKey]?.[0] ?? ''
}

function resetModal() {
  formValues.value = buildFormFromReviewTemplate(props.template)
  fieldErrors.value = {}
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function updateField(fieldKey, fieldValue) {
  formValues.value = { ...formValues.value, [fieldKey]: fieldValue }
}

function updateScaleLabel(labelIndex, labelText) {
  updateField('scale_labels', formValues.value.scale_labels.map((scaleLabel, index) => (index === labelIndex ? labelText : scaleLabel)))
}

function updateSection(sectionChange) {
  const nextSections = formValues.value.sections.map((section, index) => (index === sectionChange.sectionIndex ? sectionChange.section : section))
  updateField('sections', nextSections)
}

function finishStale() {
  emit('stale')
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, REVIEW_TEMPLATE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_NOT_FOUND) finishStale()
}

function submitTemplate() {
  const templatePayload = buildReviewTemplatePayload(formValues.value)
  if (!isCreating.value) return updateReviewTemplate(props.template.id, templatePayload)
  return createReviewTemplate(templatePayload)
}

async function saveTemplate() {
  if (isSaving.value || isFrozen.value) return
  fieldErrors.value = findReviewTemplateErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    await submitTemplate()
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
  <Modal :is-open="isOpen" :title="formTitle" size="lg" @close="closeModal">
    <p v-if="isFrozen" class="mb-3 rounded-md bg-neutral-soft px-3 py-2 text-sm text-neutral" role="status">{{ FROZEN_NOTE }}</p>
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveTemplate">
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label for="review-template-name" :class="LABEL_CLASS">Name</label>
          <input
            id="review-template-name"
            type="text"
            :maxlength="TEMPLATE_NAME_MAX_LENGTH"
            :value="formValues.name"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('name'))"
            @input="updateField('name', $event.target.value)"
          />
          <p v-if="getFieldError('name')" :class="ERROR_CLASS">{{ getFieldError('name') }}</p>
        </div>
        <div>
          <label for="review-template-applies-to" :class="LABEL_CLASS">Applies to <span class="font-normal text-ink-muted">(optional)</span></label>
          <input
            id="review-template-applies-to"
            type="text"
            :maxlength="APPLIES_TO_MAX_LENGTH"
            :value="formValues.applies_to"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('applies_to'))"
            @input="updateField('applies_to', $event.target.value)"
          />
          <p v-if="getFieldError('applies_to')" :class="ERROR_CLASS">{{ getFieldError('applies_to') }}</p>
        </div>
      </div>
      <label class="flex items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          class="size-4 rounded-sm border-line accent-accent focus-visible:ring-2 ring-focus"
          :checked="formValues.has_observations"
          :disabled="isFormDisabled"
          @change="updateField('has_observations', $event.target.checked)"
        />
        Takes classroom observations
      </label>
      <fieldset class="space-y-2">
        <legend class="text-sm font-semibold text-ink">Rating scale, from lowest to highest</legend>
        <p v-if="getFieldError('scale_labels')" :class="ERROR_CLASS">{{ getFieldError('scale_labels') }}</p>
        <div class="grid gap-2 sm:grid-cols-5">
          <div v-for="(scaleLabel, labelIndex) in formValues.scale_labels" :key="labelIndex">
            <label :for="`review-template-scale-${labelIndex}`" class="mb-1 block text-xs font-semibold text-ink-muted">{{ labelIndex + 1 }}</label>
            <input
              :id="`review-template-scale-${labelIndex}`"
              type="text"
              :maxlength="SCALE_LABEL_MAX_LENGTH"
              :value="scaleLabel"
              :class="INPUT_CLASS"
              :disabled="isFormDisabled"
              :aria-invalid="Boolean(getFieldError(`scale_labels.${labelIndex}`))"
              @input="updateScaleLabel(labelIndex, $event.target.value)"
            />
            <p v-if="getFieldError(`scale_labels.${labelIndex}`)" :class="ERROR_CLASS">{{ getFieldError(`scale_labels.${labelIndex}`) }}</p>
          </div>
        </div>
      </fieldset>
      <ReviewTemplateSectionsEditor
        :sections="formValues.sections"
        :field-errors="fieldErrors"
        :is-disabled="isFormDisabled"
        @update:section="updateSection"
        @add-section="formValues = addTemplateSection(formValues)"
        @remove-section="formValues = removeTemplateSection(formValues, $event)"
      />
      <WeightTotalIndicator :total-hundredths="weightTotal" />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">
        {{ isFrozen ? 'Close' : 'Cancel' }}
      </button>
      <button v-if="isFrozen" type="button" :class="PRIMARY_BUTTON_CLASS" @click="emit('copy')">Copy to change</button>
      <button v-else type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
