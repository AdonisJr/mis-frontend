<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { runLeaveCarryOver } from '@/services/leaveBalanceService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { buildCarryOverResultText } from '@/utils/leaveBalanceDisplay.js'
import { findCarryOverErrors, listCarryOverYearOptions } from '@/utils/leaveBalanceForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const MODAL_TITLE = 'Run carry-over'
const CONFIRM_TITLE = 'Run carry-over'
const CONFIRM_LABEL = 'Run carry-over'
const FIELD_ID = 'leave-carry-over-from-year'
const ERROR_ID = 'leave-carry-over-from-year-error'
const YEAR_TEXT_LENGTH = 4
const HTTP_UNPROCESSABLE_ENTITY = 422

const RUN_FAILED_MESSAGE = 'Could not run the carry-over.'
const RUN_SUCCESS_MESSAGE = 'Carry-over finished.'
const HINT_TEXT = 'Moves unused days from the chosen year into the next one for every type that allows carry-over.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
})

const emit = defineEmits(['close', 'changed'])

const fromYear = ref('')
const fieldErrors = ref({})
const resultText = ref('')
const isConfirmOpen = ref(false)
const isRunning = ref(false)
const currentYear = ref(0)

const toast = useToast()

const yearOptions = computed(() => listCarryOverYearOptions(currentYear.value))
const confirmMessage = computed(
  () =>
    `Carry over unused ${fromYear.value} balances into ${Number(fromYear.value) + 1}? Days above each type's limit expire. Running it again is safe.`,
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  currentYear.value = Number(getManilaTodayIso(new Date()).slice(0, YEAR_TEXT_LENGTH))
  fromYear.value = String(currentYear.value - 1)
  fieldErrors.value = {}
  resultText.value = ''
  isConfirmOpen.value = false
  isRunning.value = false
}

function closeModal() {
  if (isRunning.value) return
  emit('close')
}

function askConfirmation() {
  fieldErrors.value = findCarryOverErrors(fromYear.value, currentYear.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  isConfirmOpen.value = true
}

function applyRunError(error) {
  const validationErrors = error.response?.data?.errors
  const isInvalid = error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors
  if (isInvalid) fieldErrors.value = validationErrors
  toastRequestError(error, RUN_FAILED_MESSAGE)
}

async function confirmRun() {
  if (isRunning.value) return
  isRunning.value = true
  try {
    const runResponse = await runLeaveCarryOver(Number(fromYear.value))
    resultText.value = buildCarryOverResultText(runResponse)
    toast.success(RUN_SUCCESS_MESSAGE)
    emit('changed')
  } catch (error) {
    applyRunError(error)
  } finally {
    isRunning.value = false
    isConfirmOpen.value = false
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
    <div class="space-y-4">
      <div>
        <label :for="FIELD_ID" class="mb-1 block text-sm font-semibold text-ink">From year</label>
        <select
          :id="FIELD_ID"
          v-model="fromYear"
          :class="INPUT_CLASS"
          :disabled="isRunning"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'from_year'))"
          :aria-describedby="getFirstFieldError(fieldErrors, 'from_year') ? ERROR_ID : undefined"
        >
          <option v-for="yearOption in yearOptions" :key="yearOption" :value="yearOption">{{ yearOption }}</option>
        </select>
        <p v-if="getFirstFieldError(fieldErrors, 'from_year')" :id="ERROR_ID" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'from_year') }}
        </p>
      </div>
      <p class="text-xs text-ink-muted">{{ HINT_TEXT }}</p>
      <p v-if="resultText" class="rounded-md bg-accent-soft px-3 py-2 text-sm tabular-nums text-ink" role="status">{{ resultText }}</p>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isRunning" @click="closeModal">
        Close
      </button>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isRunning" @click="askConfirmation">
        Run carry-over
      </button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="isConfirmOpen"
    :title="CONFIRM_TITLE"
    :message="confirmMessage"
    :confirm-label="CONFIRM_LABEL"
    :is-loading="isRunning"
    @confirm="confirmRun"
    @cancel="isConfirmOpen = false"
  />
</template>
