<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Printer } from '@lucide/vue'
import CloseoutExpectedTable from '@/components/CloseoutExpectedTable.vue'
import CloseoutOverShortSummary from '@/components/CloseoutOverShortSummary.vue'
import CloseoutReportSheet from '@/components/CloseoutReportSheet.vue'
import DenominationCountGrid from '@/components/DenominationCountGrid.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import DayEndHistoryPanelView from '@/views/DayEndHistoryPanelView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  fetchMyDayCloseout,
  saveMyDayCloseoutCounts,
  submitMyDayCloseout,
} from '@/services/closeoutService.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import {
  CHANGED_AFTER_CLOSE_CHIP,
  CLOSEOUT_STATUS_DRAFT,
  buildExpectedRows,
  buildSubmitConfirmText,
  getCloseoutStatusChip,
  readExpectedDrawerCents,
} from '@/utils/closeoutDisplay.js'
import {
  CHECK_TOTAL_FIELD,
  REMARK_MAX_LENGTH,
  buildCloseoutCountsPayload,
  buildCloseoutSubmitPayload,
  computeCountedCents,
  computeLiveOverShortCents,
  createCloseoutForm,
  findBusinessDateError,
  findCloseoutFormErrors,
  findRemarkError,
  isCloseoutFormChanged,
} from '@/utils/closeoutForm.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { SKELETON_ALIGN_END, buildBlankSkeletonColumns } from '@/utils/skeletonLayout.js'

const HTTP_UNPROCESSABLE_ENTITY = 422
const REMARK_FIELD = 'remark'
const STATUS_FIELD = 'status'
const DATE_LABEL = 'Business date'
const CHECK_LABEL = 'Counted check total'
const REMARK_LABEL = 'Remark'
const EXPECTED_TITLE = 'Expected collections'
const COUNT_TITLE = 'Cash count'
const SUBMIT_TITLE = 'Submit day-end'
const SAVE_LABEL = 'Save draft'
const SUBMIT_LABEL = 'Submit'
const PRINT_LABEL = 'Print'
const PRINT_HINT = 'Save the count before printing.'
const SKELETON_EXPECTED_COLUMNS = buildBlankSkeletonColumns(3)
const SKELETON_COUNT_COLUMNS = buildBlankSkeletonColumns(3)
const SKELETON_CELL_CLASS = 'px-4 py-2'
const SKELETON_EXPECTED_ALIGN_BY_KEY = { 'column-1': SKELETON_ALIGN_END, 'column-2': SKELETON_ALIGN_END }
const REOPENED_PREFIX = 'Reopened by the accountant:'
const SAVED_MESSAGE = 'Day-end count saved.'
const SUBMITTED_MESSAGE = 'Day-end submitted.'
const LOAD_FAILED_MESSAGE = 'Could not load the day-end.'
const SAVE_FAILED_MESSAGE = 'Could not save the day-end count.'
const SUBMIT_FAILED_MESSAGE = 'Could not submit the day-end.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const todayIso = toIsoDate(new Date())
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)

const businessDate = ref(todayIso)
const dateError = ref('')
const closeout = ref(null)
const closeoutForm = ref(createCloseoutForm(null))
const fieldErrors = ref({})
const isDayLoading = ref(false)
const isSaving = ref(false)
const isSubmitConfirmOpen = ref(false)
const historyRefreshKey = ref(0)
let dayRequestId = 0

const toast = useToast()

const isEditable = computed(() => closeout.value?.can_edit === true)
const isChanged = computed(() => closeout.value !== null && isCloseoutFormChanged(closeoutForm.value, closeout.value))
const overShortCents = computed(() => computeLiveOverShortCents(closeoutForm.value, closeout.value))
const countedCents = computed(() => computeCountedCents(closeoutForm.value))
const expectedCents = computed(() => readExpectedDrawerCents(closeout.value))
const expectedRows = computed(() => buildExpectedRows(closeout.value))
const hasNowColumns = computed(() => closeout.value?.live_expected !== null && typeof closeout.value?.live_expected === 'object')
const statusChip = computed(() => getCloseoutStatusChip(closeout.value?.status))
const canPrint = computed(() => closeout.value !== null && !isChanged.value)
const submitConfirmText = computed(() => buildSubmitConfirmText(overShortCents.value))
const remarkError = computed(() => getFirstFieldError(fieldErrors.value, REMARK_FIELD))
const checkError = computed(() => getFirstFieldError(fieldErrors.value, CHECK_TOTAL_FIELD))
const reopenText = computed(() => {
  const isDraftReopened = closeout.value?.status === CLOSEOUT_STATUS_DRAFT && closeout.value.reopen_reason
  return isDraftReopened ? `${REOPENED_PREFIX} ${closeout.value.reopen_reason}` : ''
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyCloseout(closeoutResponse, keptRemark) {
  closeout.value = closeoutResponse?.cashier_closeout ?? null
  closeoutForm.value = createCloseoutForm(closeout.value)
  if (keptRemark !== undefined) closeoutForm.value.remark = keptRemark
  fieldErrors.value = {}
}

async function loadDay(keptRemark) {
  const requestId = ++dayRequestId
  isDayLoading.value = true
  try {
    const dayResponse = await fetchMyDayCloseout(businessDate.value)
    if (requestId !== dayRequestId) return
    applyCloseout(dayResponse, keptRemark)
  } catch (error) {
    if (requestId !== dayRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === dayRequestId) isDayLoading.value = false
  }
}

function changeBusinessDate(nextDate) {
  businessDate.value = nextDate
  dateError.value = findBusinessDateError(nextDate, todayIso)
  if (dateError.value !== '') return
  loadDay()
}

function updateCount(code, quantityText) {
  closeoutForm.value.counts[code] = quantityText
}

function applyRequestError(error, fallbackMessage) {
  const serverErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && serverErrors) fieldErrors.value = serverErrors
  toastRequestError(error, fallbackMessage)
}

async function saveDraft() {
  if (isSaving.value || !isEditable.value) return
  fieldErrors.value = findCloseoutFormErrors(closeoutForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    const keptRemark = closeoutForm.value.remark
    const saveResponse = await saveMyDayCloseoutCounts(buildCloseoutCountsPayload(closeoutForm.value, businessDate.value))
    applyCloseout(saveResponse, keptRemark)
    toast.success(SAVED_MESSAGE)
    historyRefreshKey.value += 1
  } catch (error) {
    applyRequestError(error, SAVE_FAILED_MESSAGE)
  } finally {
    isSaving.value = false
  }
}

function findSubmitErrors() {
  const submitErrors = findCloseoutFormErrors(closeoutForm.value)
  const remarkMessage = findRemarkError(closeoutForm.value.remark, overShortCents.value)
  if (remarkMessage !== '') submitErrors[REMARK_FIELD] = [remarkMessage]
  return submitErrors
}

async function applySubmitError(error, keptRemark) {
  const serverErrors = error.response?.data?.errors
  const isUnprocessable = error.response?.status === HTTP_UNPROCESSABLE_ENTITY
  if (!isUnprocessable || !(serverErrors?.[REMARK_FIELD] || serverErrors?.[STATUS_FIELD])) {
    applyRequestError(error, SUBMIT_FAILED_MESSAGE)
    return
  }
  toastRequestError(error, SUBMIT_FAILED_MESSAGE)
  await loadDay(keptRemark)
  if (serverErrors[REMARK_FIELD]) fieldErrors.value = { [REMARK_FIELD]: serverErrors[REMARK_FIELD] }
}

async function saveCountsBeforeSubmit(keptRemark) {
  if (!isChanged.value) return
  const saveResponse = await saveMyDayCloseoutCounts(buildCloseoutCountsPayload(closeoutForm.value, businessDate.value))
  applyCloseout(saveResponse, keptRemark)
}

async function confirmSubmit() {
  if (isSaving.value) return
  fieldErrors.value = findSubmitErrors()
  if (Object.keys(fieldErrors.value).length > 0) {
    isSubmitConfirmOpen.value = false
    return
  }
  isSaving.value = true
  const keptRemark = closeoutForm.value.remark
  try {
    await saveCountsBeforeSubmit(keptRemark)
    const submitResponse = await submitMyDayCloseout(buildCloseoutSubmitPayload(closeoutForm.value, businessDate.value))
    applyCloseout(submitResponse)
    toast.success(SUBMITTED_MESSAGE)
    historyRefreshKey.value += 1
  } catch (error) {
    await applySubmitError(error, keptRemark)
  } finally {
    isSaving.value = false
    isSubmitConfirmOpen.value = false
  }
}

function printReport() {
  window.print()
}

onMounted(loadDay)
</script>

<template>
  <div class="space-y-4">
    <div class="space-y-4 print:hidden">
      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-end justify-between gap-3 border-b border-line px-4 py-3">
          <div class="flex flex-wrap items-end gap-3">
            <div class="w-44">
              <label for="day-end-date" class="mb-1 block text-sm font-semibold text-ink">{{ DATE_LABEL }}</label>
              <input
                id="day-end-date"
                type="date"
                :value="businessDate"
                :max="todayIso"
                :class="INPUT_CLASS"
                :disabled="isSaving"
                :aria-invalid="dateError !== ''"
                @input="changeBusinessDate($event.target.value)"
              />
            </div>
            <div class="flex flex-wrap items-center gap-2 pb-2">
              <span v-if="statusChip" :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
              <span v-if="closeout?.is_changed_after_close" :class="[CHIP_CLASS, CHANGED_AFTER_CLOSE_CHIP.colorClass]">
                {{ CHANGED_AFTER_CLOSE_CHIP.label }}
              </span>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span v-if="closeout !== null && !canPrint" class="text-xs text-ink-muted">{{ PRINT_HINT }}</span>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="!canPrint || isSaving" @click="printReport">
              <Printer :size="16" aria-hidden="true" />
              {{ PRINT_LABEL }}
            </button>
            <template v-if="isEditable">
              <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving || isDayLoading" @click="saveDraft">
                {{ SAVE_LABEL }}
              </button>
              <button
                type="button"
                :class="PRIMARY_BUTTON_CLASS"
                :disabled="isSaving || isDayLoading"
                @click="isSubmitConfirmOpen = true"
              >
                {{ SUBMIT_LABEL }}
              </button>
            </template>
          </div>
        </div>
        <p v-if="dateError !== ''" role="alert" class="px-4 py-2 text-xs text-danger">{{ dateError }}</p>
        <p v-if="reopenText !== ''" role="status" class="px-4 py-2 text-sm text-warning">{{ reopenText }}</p>
      </section>

      <SkeletonRegion v-if="isDayLoading && closeout === null" class="space-y-4">
        <SkeletonPanel>
          <SkeletonTable
            :columns="SKELETON_EXPECTED_COLUMNS"
            :align-by-key="SKELETON_EXPECTED_ALIGN_BY_KEY"
            :cell-class="SKELETON_CELL_CLASS"
            :row-count="4"
          />
        </SkeletonPanel>
        <SkeletonPanel>
          <SkeletonTable :columns="SKELETON_COUNT_COLUMNS" :cell-class="SKELETON_CELL_CLASS" :row-count="6" />
        </SkeletonPanel>
      </SkeletonRegion>

      <template v-if="closeout !== null">
        <section class="rounded-lg border border-line bg-surface">
          <div class="border-b border-line px-4 py-3">
            <h2 class="text-sm font-bold text-ink">{{ EXPECTED_TITLE }}</h2>
          </div>
          <CloseoutExpectedTable :rows="expectedRows" :has-now-columns="hasNowColumns" />
        </section>

        <section class="rounded-lg border border-line bg-surface">
          <div class="border-b border-line px-4 py-3">
            <h2 class="text-sm font-bold text-ink">{{ COUNT_TITLE }}</h2>
          </div>
          <DenominationCountGrid
            :counts="closeoutForm.counts"
            :field-errors="fieldErrors"
            :is-read-only="!isEditable || isSaving"
            @update:count="updateCount"
          />
          <div class="border-t border-line px-4 py-3 sm:w-72">
            <label for="closeout-check-total" class="mb-1 block text-sm font-semibold text-ink">{{ CHECK_LABEL }}</label>
            <input
              id="closeout-check-total"
              v-model="closeoutForm.countedCheckText"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              :class="INPUT_CLASS"
              :disabled="!isEditable || isSaving"
              :aria-invalid="checkError !== ''"
            />
            <p v-if="checkError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ checkError }}</p>
          </div>
        </section>

        <CloseoutOverShortSummary
          :expected-cents="expectedCents"
          :counted-cents="countedCents"
          :over-short-cents="overShortCents"
        />

        <section class="rounded-lg border border-line bg-surface px-4 py-3">
          <label for="closeout-remark" class="mb-1 block text-sm font-semibold text-ink">{{ REMARK_LABEL }}</label>
          <textarea
            id="closeout-remark"
            v-model="closeoutForm.remark"
            rows="3"
            :maxlength="REMARK_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="!isEditable || isSaving"
            :aria-invalid="remarkError !== ''"
          ></textarea>
          <p v-if="remarkError !== ''" role="alert" class="mt-1 text-xs text-danger">{{ remarkError }}</p>
        </section>
      </template>

      <DayEndHistoryPanelView :refresh-key="historyRefreshKey" @open-date="changeBusinessDate" />
    </div>

    <div v-if="closeout !== null && canPrint" class="hidden print:block">
      <CloseoutReportSheet :closeout="closeout" :school-name="schoolName" />
    </div>

    <ConfirmDialog
      :is-open="isSubmitConfirmOpen"
      :title="SUBMIT_TITLE"
      :message="submitConfirmText"
      :confirm-label="SUBMIT_LABEL"
      :is-loading="isSaving"
      @confirm="confirmSubmit"
      @cancel="isSubmitConfirmOpen = false"
    />
  </div>
</template>
