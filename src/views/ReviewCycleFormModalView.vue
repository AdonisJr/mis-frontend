<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ReviewCycleAssignmentsEditor from '@/components/ReviewCycleAssignmentsEditor.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { createReviewCycle, fetchReviewTemplates, updateReviewCycle } from '@/services/performanceService.js'
import { fetchAllPositions } from '@/services/positionService.js'
import { fetchSchoolYears } from '@/services/schoolYearService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  CYCLE_NAME_MAX_LENGTH,
  CYCLE_PERIOD_MAX_LENGTH,
  REVIEW_CYCLE_FIELD_KEYS,
  addCycleAssignment,
  appendUnmappedPositions,
  buildFormFromReviewCycle,
  buildPositionOptions,
  buildReviewCyclePayload,
  buildTemplateOptions,
  findReviewCycleErrors,
  removeCycleAssignment,
} from '@/utils/reviewCycleForm.js'

const FORM_ID = 'review-cycle-form'
const HTTP_NOT_FOUND = 404
const OPTIONS_FAILED_MESSAGE = 'Could not load the school years, templates and positions.'
const SAVE_FAILED_MESSAGE = 'Could not save the cycle.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const CREATE_SUCCESS_MESSAGE = 'Cycle added.'
const UPDATE_SUCCESS_MESSAGE = 'Cycle updated.'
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
  cycle: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved', 'stale'])

const formValues = ref(buildFormFromReviewCycle(null))
const fieldErrors = ref({})
const schoolYears = ref([])
const templates = ref([])
const positions = ref([])
const isSaving = ref(false)
const isLoadingOptions = ref(false)
let optionsRequestId = 0

const toast = useToast()

const isCreating = computed(() => props.cycle === null)
const formTitle = computed(() => (isCreating.value ? 'Add review cycle' : 'Edit review cycle'))
const isFormDisabled = computed(() => isSaving.value || isLoadingOptions.value)
const templateOptions = computed(() => buildTemplateOptions(templates.value, props.cycle))
const positionOptions = computed(() => buildPositionOptions(positions.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getFieldError(fieldKey) {
  return fieldErrors.value[fieldKey]?.[0] ?? ''
}

async function loadOptions() {
  const requestId = ++optionsRequestId
  isLoadingOptions.value = true
  try {
    const [yearResponse, templateResponse, positionResponse] = await Promise.all([
      fetchSchoolYears(),
      fetchReviewTemplates(),
      fetchAllPositions({}),
    ])
    if (requestId !== optionsRequestId) return
    schoolYears.value = yearResponse?.school_years ?? []
    templates.value = templateResponse?.review_templates ?? []
    positions.value = positionResponse?.positions ?? []
  } catch (error) {
    if (requestId === optionsRequestId) toastRequestError(error, OPTIONS_FAILED_MESSAGE)
  } finally {
    if (requestId === optionsRequestId) isLoadingOptions.value = false
  }
}

function resetModal() {
  formValues.value = buildFormFromReviewCycle(props.cycle)
  fieldErrors.value = {}
  isSaving.value = false
  loadOptions()
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function updateField(fieldKey, fieldValue) {
  formValues.value = { ...formValues.value, [fieldKey]: fieldValue }
}

function updateAssignment(assignmentChange) {
  const nextAssignments = formValues.value.assignments.map((assignment, index) =>
    index === assignmentChange.assignmentIndex ? assignmentChange.assignment : assignment,
  )
  updateField('assignments', nextAssignments)
}

function mapRemainingPositions() {
  formValues.value = appendUnmappedPositions(formValues.value, positionOptions.value.map((option) => option.value))
}

function finishStale() {
  emit('stale')
  emit('close')
}

function applySaveError(error) {
  const routedError = routeValidationError(error, REVIEW_CYCLE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_NOT_FOUND) finishStale()
}

function submitCycle() {
  const cyclePayload = buildReviewCyclePayload(formValues.value)
  if (!isCreating.value) return updateReviewCycle(props.cycle.id, cyclePayload)
  return createReviewCycle(cyclePayload)
}

async function saveCycle() {
  if (isSaving.value) return
  fieldErrors.value = findReviewCycleErrors(formValues.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  const wasCreating = isCreating.value
  isSaving.value = true
  try {
    await submitCycle()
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
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveCycle">
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label for="review-cycle-name" :class="LABEL_CLASS">Name</label>
          <input
            id="review-cycle-name"
            type="text"
            :maxlength="CYCLE_NAME_MAX_LENGTH"
            :value="formValues.name"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('name'))"
            @input="updateField('name', $event.target.value)"
          />
          <p v-if="getFieldError('name')" :class="ERROR_CLASS">{{ getFieldError('name') }}</p>
        </div>
        <div>
          <label for="review-cycle-school-year" :class="LABEL_CLASS">School year</label>
          <select
            id="review-cycle-school-year"
            :value="formValues.school_year_id"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('school_year_id'))"
            @change="updateField('school_year_id', $event.target.value)"
          >
            <option value="">Choose…</option>
            <option v-for="schoolYear in schoolYears" :key="schoolYear.id" :value="String(schoolYear.id)">{{ schoolYear.name }}</option>
          </select>
          <p v-if="getFieldError('school_year_id')" :class="ERROR_CLASS">{{ getFieldError('school_year_id') }}</p>
        </div>
      </div>
      <div class="grid gap-3 sm:grid-cols-3">
        <div>
          <label for="review-cycle-period" :class="LABEL_CLASS">Period</label>
          <input
            id="review-cycle-period"
            type="text"
            placeholder="e.g. Annual 2026"
            :maxlength="CYCLE_PERIOD_MAX_LENGTH"
            :value="formValues.period"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('period'))"
            @input="updateField('period', $event.target.value)"
          />
          <p v-if="getFieldError('period')" :class="ERROR_CLASS">{{ getFieldError('period') }}</p>
        </div>
        <div>
          <label for="review-cycle-start" :class="LABEL_CLASS">Start date</label>
          <input
            id="review-cycle-start"
            type="date"
            :value="formValues.start_date"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('start_date'))"
            @input="updateField('start_date', $event.target.value)"
          />
          <p v-if="getFieldError('start_date')" :class="ERROR_CLASS">{{ getFieldError('start_date') }}</p>
        </div>
        <div>
          <label for="review-cycle-due" :class="LABEL_CLASS">Due date</label>
          <input
            id="review-cycle-due"
            type="date"
            :value="formValues.due_date"
            :class="INPUT_CLASS"
            :disabled="isFormDisabled"
            :aria-invalid="Boolean(getFieldError('due_date'))"
            @input="updateField('due_date', $event.target.value)"
          />
          <p v-if="getFieldError('due_date')" :class="ERROR_CLASS">{{ getFieldError('due_date') }}</p>
        </div>
      </div>
      <ReviewCycleAssignmentsEditor
        :assignments="formValues.assignments"
        :bulk-template-id="formValues.bulk_template_id"
        :template-options="templateOptions"
        :position-options="positionOptions"
        :field-errors="fieldErrors"
        :is-disabled="isFormDisabled"
        @update:assignment="updateAssignment"
        @update:bulk-template-id="updateField('bulk_template_id', $event)"
        @add="formValues = addCycleAssignment(formValues)"
        @remove="formValues = removeCycleAssignment(formValues, $event)"
        @map-remaining="mapRemainingPositions"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isFormDisabled">
        {{ isSaving ? 'Saving…' : 'Save' }}
      </button>
    </template>
  </Modal>
</template>
