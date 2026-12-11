<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import PayPeriodTable from '@/components/PayPeriodTable.vue'
import PayPeriodToolbar from '@/components/PayPeriodToolbar.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { deletePayPeriod, fetchPayPeriods, generatePayPeriods } from '@/services/payScheduleService.js'
import { getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import {
  buildGenerateResultMessage,
  buildPayPeriodRows,
  buildPeriodDeleteMessage,
  listGenerateYearOptions,
} from '@/utils/payPeriodDisplay.js'
import { buildGeneratePayload, createGenerateForm, findGenerateErrors } from '@/utils/payScheduleForm.js'

const TITLE_PREFIX = 'Periods — '
const DELETE_TITLE = 'Delete period'
const DELETE_CONFIRM_LABEL = 'Delete'
const YEAR_TEXT_LENGTH = 4
const HTTP_UNPROCESSABLE_ENTITY = 422

const LOAD_FAILED_MESSAGE = 'Could not load the periods.'
const GENERATE_FAILED_MESSAGE = 'Could not generate the periods.'
const DELETE_SUCCESS_MESSAGE = 'Period deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the period.'
const INVALID_YEAR_MESSAGE = 'Choose a valid year.'

const props = defineProps({
  schedule: { type: Object, required: true },
})

const toast = useToast()

const currentYear = getManilaTodayIso(new Date()).slice(0, YEAR_TEXT_LENGTH)
const year = ref(currentYear)
const periods = ref([])
const isLoading = ref(false)
const isGenerating = ref(false)
const deletingPeriod = ref(null)
const isDeleting = ref(false)
let periodsRequestId = 0

const yearOptions = listGenerateYearOptions(currentYear)
const rows = computed(() => buildPayPeriodRows(periods.value, props.schedule.frequency))
const isDeleteConfirmOpen = computed(() => deletingPeriod.value !== null)
const deleteMessage = computed(() => (deletingPeriod.value === null ? '' : buildPeriodDeleteMessage(deletingPeriod.value)))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function readValidationMessage(error) {
  const isValidationError = error.response?.status === HTTP_UNPROCESSABLE_ENTITY
  return isValidationError ? (error.response.data?.errors?.year?.[0] ?? null) : null
}

async function loadPeriods() {
  const requestId = ++periodsRequestId
  isLoading.value = true
  try {
    const periodResponse = await fetchPayPeriods(props.schedule.id, { year: Number(year.value) })
    if (requestId !== periodsRequestId) return
    periods.value = periodResponse?.pay_periods ?? []
  } catch (error) {
    if (requestId !== periodsRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === periodsRequestId) isLoading.value = false
  }
}

async function generatePeriods() {
  if (isGenerating.value) return
  const generateForm = createGenerateForm(year.value)
  if (Object.keys(findGenerateErrors(generateForm)).length > 0) {
    toast.error(INVALID_YEAR_MESSAGE)
    return
  }
  isGenerating.value = true
  try {
    const generateResponse = await generatePayPeriods(props.schedule.id, buildGeneratePayload(generateForm))
    toast.success(buildGenerateResultMessage(generateResponse))
  } catch (error) {
    const validationMessage = readValidationMessage(error)
    if (validationMessage !== null) toast.error(validationMessage)
    else toastRequestError(error, GENERATE_FAILED_MESSAGE)
  } finally {
    isGenerating.value = false
    loadPeriods()
  }
}

function cancelDelete() {
  if (isDeleting.value) return
  deletingPeriod.value = null
}

async function confirmDelete() {
  if (isDeleting.value || !deletingPeriod.value) return
  isDeleting.value = true
  try {
    await deletePayPeriod(deletingPeriod.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    deletingPeriod.value = null
    loadPeriods()
  }
}

function requestDelete(periodRow) {
  deletingPeriod.value = periods.value.find((period) => period.id === periodRow.id) ?? null
}

watch(year, loadPeriods, { immediate: true })
</script>

<template>
  <div>
    <section class="rounded-lg border border-line bg-surface">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ TITLE_PREFIX }}{{ schedule.name }}</h2>
      </div>
      <PayPeriodToolbar
        v-model:year="year"
        :year-options="yearOptions"
        :can-generate="schedule.is_active"
        :is-busy="isGenerating"
        @generate="generatePeriods"
      />
      <PayPeriodTable :rows="rows" :is-loading="isLoading" :is-busy="isDeleting" @delete="requestDelete" />
    </section>

    <ConfirmDialog
      :is-open="isDeleteConfirmOpen"
      :title="DELETE_TITLE"
      :message="deleteMessage"
      :confirm-label="DELETE_CONFIRM_LABEL"
      is-destructive
      :is-loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="cancelDelete"
    />
  </div>
</template>
