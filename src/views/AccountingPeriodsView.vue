<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import AccountingPeriodTable from '@/components/AccountingPeriodTable.vue'
import AccountingYearPicker from '@/components/AccountingYearPicker.vue'
import YearEndClosePanel from '@/components/YearEndClosePanel.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import { PERIOD_ADMIN_ROLES } from '@/routeRoles.js'
import { fetchAccountingYear, postYearEndClose, prepareYearEndClose } from '@/services/accountingPeriodService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { useAuthStore } from '@/stores/authStore.js'
import AccountingPeriodCloseModalView from '@/views/AccountingPeriodCloseModalView.vue'
import PeriodReasonModalView from '@/views/PeriodReasonModalView.vue'
import {
  ACCOUNTING_YEAR_MAX,
  ACCOUNTING_YEAR_MIN,
  buildAccountingYearParams,
  buildPeriodRows,
  buildYearQuery,
  findYearError,
  parseYearText,
  readYearQuery,
} from '@/utils/accountingPeriodDisplay.js'
import { buildReopenAction, buildUndoAction, buildYearEndPayload } from '@/utils/accountingPeriodForm.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import {
  buildClosingPreview,
  buildPostYearEndConfirmMessage,
  buildPrepareConfirmMessage,
  buildYearEndActions,
  buildYearEndStateText,
  buildYearEndSummary,
  getYearEndStatusChip,
} from '@/utils/yearEndCloseDisplay.js'

const CONFIRM_NONE = ''
const CONFIRM_PREPARE = 'prepare'
const CONFIRM_POST = 'post'
const PREPARE_TITLE = 'Prepare year-end close'
const POST_TITLE = 'Post year-end close'
const PREPARE_CONFIRM_LABEL = 'Prepare'
const POST_CONFIRM_LABEL = 'Post'
const MONTHS_TITLE = 'Months'
const YEAR_STEP = 1

const LOAD_FAILED_MESSAGE = 'Could not load the accounting year.'
const PREPARE_FAILED_MESSAGE = 'Could not prepare the year-end close.'
const POST_FAILED_MESSAGE = 'Could not post the year-end close.'
const PREPARE_SUCCESS_MESSAGE = 'Year-end close prepared.'
const POST_SUCCESS_MESSAGE = 'Year-end close posted.'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const accountingYear = ref(null)
const yearText = ref('')
const yearError = ref('')
const isLoading = ref(false)
const isMutating = ref(false)
const closeTarget = ref(null)
const reasonAction = ref(null)
const confirmKind = ref(CONFIRM_NONE)
let yearRequestId = 0

const isAdminViewer = computed(() => authStore.hasAnyRole(PERIOD_ADMIN_ROLES))
const isBusy = computed(() => isLoading.value || isMutating.value)
const periodRows = computed(() => buildPeriodRows(accountingYear.value))
const yearEndClose = computed(() => accountingYear.value?.year_end_close ?? null)
const summaryItems = computed(() => buildYearEndSummary(yearEndClose.value))
const preview = computed(() => buildClosingPreview(accountingYear.value?.closing_preview))
const actions = computed(() => buildYearEndActions(accountingYear.value, isAdminViewer.value))
const stateText = computed(() => buildYearEndStateText(accountingYear.value))
const statusChip = computed(() => getYearEndStatusChip(yearEndClose.value?.status))
const isPrepareOpen = computed(() => confirmKind.value === CONFIRM_PREPARE)
const isPostOpen = computed(() => confirmKind.value === CONFIRM_POST)
const confirmTitle = computed(() => (isPrepareOpen.value ? PREPARE_TITLE : POST_TITLE))
const confirmLabel = computed(() => (isPrepareOpen.value ? PREPARE_CONFIRM_LABEL : POST_CONFIRM_LABEL))
const confirmMessage = computed(() => {
  if (isPrepareOpen.value) return buildPrepareConfirmMessage(accountingYear.value)
  return buildPostYearEndConfirmMessage(accountingYear.value)
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function showAccountingYear(nextYear) {
  accountingYear.value = nextYear
  yearText.value = String(nextYear.year)
  yearError.value = ''
}

async function loadYear() {
  const requestId = ++yearRequestId
  isLoading.value = true
  try {
    const yearResponse = await fetchAccountingYear(buildAccountingYearParams(readYearQuery(route.query)))
    if (requestId !== yearRequestId) return
    showAccountingYear(yearResponse.accounting_year)
  } catch (error) {
    if (requestId !== yearRequestId) return
    accountingYear.value = null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === yearRequestId) isLoading.value = false
  }
}

function changeYear(nextYearText) {
  yearText.value = nextYearText
  yearError.value = findYearError(nextYearText)
  if (yearError.value !== '') return
  router.replace({ query: buildYearQuery(parseYearText(nextYearText)) })
}

function stepYear(yearDelta) {
  const baseYear = parseYearText(yearText.value) ?? accountingYear.value?.year
  const steppedYear = baseYear + yearDelta
  if (steppedYear < ACCOUNTING_YEAR_MIN || steppedYear > ACCOUNTING_YEAR_MAX) return
  changeYear(String(steppedYear))
}

function applyChangedYear(changedYear) {
  closeTarget.value = null
  reasonAction.value = null
  if (changedYear === null) return loadYear()
  // a write answered after the user moved to another year must not overwrite that year
  if (accountingYear.value?.year !== changedYear.year) return
  showAccountingYear(changedYear)
}

function showYearEndFailure(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (!routedError.shouldReload) return toastRequestError(error, fallbackMessage)
  toast.error(routedError.message || fallbackMessage)
  loadYear()
}

async function runYearEndAction(yearEndAction) {
  if (isMutating.value) return
  isMutating.value = true
  try {
    const actionResponse = await yearEndAction.submit(buildYearEndPayload(accountingYear.value.year))
    toast.success(yearEndAction.successMessage)
    applyChangedYear(actionResponse.accounting_year)
  } catch (error) {
    showYearEndFailure(error, yearEndAction.failedMessage)
  } finally {
    isMutating.value = false
    confirmKind.value = CONFIRM_NONE
  }
}

const YEAR_END_ACTIONS = Object.freeze({
  [CONFIRM_PREPARE]: Object.freeze({
    submit: prepareYearEndClose,
    successMessage: PREPARE_SUCCESS_MESSAGE,
    failedMessage: PREPARE_FAILED_MESSAGE,
  }),
  [CONFIRM_POST]: Object.freeze({
    submit: postYearEndClose,
    successMessage: POST_SUCCESS_MESSAGE,
    failedMessage: POST_FAILED_MESSAGE,
  }),
})

function confirmYearEndAction() {
  runYearEndAction(YEAR_END_ACTIONS[confirmKind.value])
}

function cancelConfirm() {
  if (isMutating.value) return
  confirmKind.value = CONFIRM_NONE
}

function openReopen(periodRow) {
  reasonAction.value = buildReopenAction(periodRow)
}

function openUndo() {
  reasonAction.value = buildUndoAction(accountingYear.value.year)
}

watch(() => route.query.year, loadYear, { immediate: true })
</script>

<template>
  <div class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ MONTHS_TITLE }}</h2>
      </div>
      <div class="border-b border-line px-4 py-3">
        <AccountingYearPicker
          :year-text="yearText"
          :year-error="yearError"
          :is-disabled="isMutating"
          @update:year-text="changeYear"
          @previous="stepYear(-YEAR_STEP)"
          @next="stepYear(YEAR_STEP)"
        />
      </div>
      <AccountingPeriodTable
        :rows="periodRows"
        :is-busy="isBusy"
        :is-loading="isLoading"
        @close="closeTarget = $event"
        @reopen="openReopen"
      />
    </section>
    <YearEndClosePanel
      v-if="accountingYear"
      :year="accountingYear.year"
      :state-text="stateText"
      :status-chip="statusChip"
      :summary-items="summaryItems"
      :preview="preview"
      :actions="actions"
      :is-busy="isBusy"
      @prepare="confirmKind = CONFIRM_PREPARE"
      @post="confirmKind = CONFIRM_POST"
      @undo="openUndo"
    />
    <ConfirmDialog
      :is-open="isPrepareOpen || isPostOpen"
      :title="confirmTitle"
      :message="confirmMessage"
      :confirm-label="confirmLabel"
      :is-loading="isMutating"
      @confirm="confirmYearEndAction"
      @cancel="cancelConfirm"
    />
    <AccountingPeriodCloseModalView
      :is-open="closeTarget !== null"
      :period-row="closeTarget"
      @close="closeTarget = null"
      @changed="applyChangedYear"
    />
    <PeriodReasonModalView
      :is-open="reasonAction !== null"
      :reason-action="reasonAction"
      @close="reasonAction = null"
      @changed="applyChangedYear"
    />
  </div>
</template>
