<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { moveApplicationStage } from '@/services/recruitmentService.js'
import { formatApplicantName } from '@/utils/applicantDisplay.js'
import {
  buildStageMovePayload,
  createStageMoveForm,
  findStageMoveErrors,
} from '@/utils/applicationStageForm.js'
import { getStageLabel, isConfirmStage, listMoveTargets } from '@/utils/applicationStageDisplay.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'

const FORM_ID = 'application-move-form'
const NOTE_ID = 'application-move-note'
const NOTE_ERROR_ID = 'application-move-note-error'
const MOVE_TITLE = 'Move application'
const NOTE_FIELD_KEYS = Object.freeze(['note'])
const STAGE_WITHDRAWN = 'withdrawn'
const MAX_NOTE_ROWS = 3

const MOVE_FAILED_MESSAGE = 'Could not move the application.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'

const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  application: { type: Object, default: null },
})

const emit = defineEmits(['close', 'moved', 'stale'])

const formValues = ref(createStageMoveForm())
const fieldErrors = ref({})
const isConfirmOpen = ref(false)
const isSaving = ref(false)

const toast = useToast()

const isOpen = computed(() => props.application !== null)
const moveTargets = computed(() => listMoveTargets(props.application))
const applicantName = computed(() => formatApplicantName(props.application?.applicant))
const confirmMessage = computed(() => {
  if (formValues.value.stage === STAGE_WITHDRAWN) {
    return `Mark ${applicantName.value} as withdrawn? The application closes for good.`
  }
  return `Reject ${applicantName.value}? The application closes for good.`
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  formValues.value = createStageMoveForm()
  fieldErrors.value = {}
  isConfirmOpen.value = false
  isSaving.value = false
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function finishStale() {
  isConfirmOpen.value = false
  emit('stale')
  emit('close')
}

function applyMoveError(error) {
  const routedError = routeValidationError(error, NOTE_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  isConfirmOpen.value = false
  if (routedError.shouldReload) {
    toast.error(routedError.message || MOVE_FAILED_MESSAGE)
    return finishStale()
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, MOVE_FAILED_MESSAGE)
  if (error.response?.status === 404) finishStale()
}

async function performMove() {
  if (isSaving.value) return
  isSaving.value = true
  try {
    await moveApplicationStage(props.application.id, buildStageMovePayload(formValues.value))
    toast.success(`Moved to ${getStageLabel(formValues.value.stage)}.`)
    isConfirmOpen.value = false
    emit('moved')
  } catch (error) {
    applyMoveError(error)
  } finally {
    isSaving.value = false
  }
}

function submitMove() {
  if (isSaving.value) return
  fieldErrors.value = findStageMoveErrors(formValues.value, moveTargets.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  if (isConfirmStage(formValues.value.stage)) {
    isConfirmOpen.value = true
    return
  }
  performMove()
}

function updateStage(nextStage) {
  formValues.value = { ...formValues.value, stage: nextStage }
}

function updateNote(nextNote) {
  formValues.value = { ...formValues.value, note: nextNote }
}

watch(() => props.application, resetModal)
</script>

<template>
  <Modal :is-open="isOpen" :title="MOVE_TITLE" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="submitMove">
      <p class="text-sm text-ink">{{ applicantName }}</p>
      <fieldset class="space-y-1" :disabled="isSaving">
        <legend class="mb-1 text-sm font-semibold text-ink">Move to</legend>
        <label v-for="targetStage in moveTargets" :key="targetStage" class="flex items-center gap-2 text-sm text-ink">
          <input
            type="radio"
            name="application-move-stage"
            :value="targetStage"
            :checked="formValues.stage === targetStage"
            class="size-4 accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
            @change="updateStage(targetStage)"
          />
          {{ getStageLabel(targetStage) }}
        </label>
        <p v-if="fieldErrors.stage" class="mt-1 text-xs text-danger">{{ fieldErrors.stage[0] }}</p>
      </fieldset>
      <div>
        <label :for="NOTE_ID" class="mb-1 block text-sm font-semibold text-ink">Note <span class="font-normal text-ink-muted">(optional)</span></label>
        <textarea
          :id="NOTE_ID"
          :rows="MAX_NOTE_ROWS"
          :value="formValues.note"
          :class="INPUT_CLASS"
          :disabled="isSaving"
          :aria-invalid="Boolean(fieldErrors.note)"
          :aria-describedby="fieldErrors.note ? NOTE_ERROR_ID : undefined"
          @input="updateNote($event.target.value)"
        ></textarea>
        <p v-if="fieldErrors.note" :id="NOTE_ERROR_ID" class="mt-1 text-xs text-danger">{{ fieldErrors.note[0] }}</p>
      </div>
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving">
        {{ isSaving ? 'Moving…' : 'Move' }}
      </button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="isConfirmOpen"
    title="Close application"
    :message="confirmMessage"
    confirm-label="Confirm"
    is-destructive
    :is-loading="isSaving"
    @confirm="performMove"
    @cancel="isConfirmOpen = false"
  />
</template>
