<script setup>
import { computed, ref, watch } from 'vue'
import { Download, Mail, RefreshCw } from '@lucide/vue'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import PayslipTable from '@/components/PayslipTable.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  PAYSLIP_EMAIL_SCOPE_ALL,
  PAYSLIP_EMAIL_SCOPE_FAILED,
  downloadPayslipFile,
  downloadRunPayslipsFile,
  fetchRunPayslips,
  generateRunPayslips,
  resendPayslipEmail,
  sendRunPayslipEmails,
} from '@/services/payslipService.js'
import { downloadBlobFile } from '@/utils/csvExport.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { readDownloadErrorOutcome } from '@/utils/fileDownloadError.js'
import {
  MAIL_LOG_NOTE,
  PAYSLIP_DOWNLOAD_NOTE,
  buildEmailPayslipsMessage,
  buildEmailQueuedMessage,
  buildMissingPayslipNote,
  buildPayslipFileName,
  buildResendFailedMessage,
  buildRunPayslipRows,
  buildRunPayslipsFileName,
  countPayslipStatuses,
  readEmailConfirmTitle,
  readPayslipPanelActions,
} from '@/utils/payslipDisplay.js'

const HTTP_NOT_FOUND = 404
const ACTION_DOWNLOAD_ALL = 'download-all'
const ACTION_GENERATE = 'generate'
const ACTION_EMAIL = 'email'
const ACTION_ROW = 'row'
const EMPTY_TEXT = 'No employees in this run.'
const CONFIRM_LABEL = 'Queue emails'
const LOAD_FAILED_MESSAGE = 'Could not load the payslips.'
const DOWNLOAD_FAILED_MESSAGE = 'Could not download the payslips.'
const EMAIL_FAILED_MESSAGE = 'Could not queue the payslip emails.'
const RESEND_FAILED_MESSAGE = 'Could not resend the payslip.'
const GENERATE_FAILED_MESSAGE = 'Could not generate the payslips.'
const ALL_DOWNLOADED_MESSAGE = 'Payslips downloaded.'
const ROW_DOWNLOADED_MESSAGE = 'Payslip downloaded.'
const RESEND_QUEUED_MESSAGE = 'Payslip email queued again.'
const GENERATE_QUEUED_MESSAGE = 'Payslip generation queued. Refresh in a moment.'
const PREPARING_LABEL = 'Preparing…'
const NOTE_CLASS = 'border-b border-line px-4 py-2 text-xs'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  run: { type: Object, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['stale'])

const toast = useToast()

const payslips = ref([])
const isMailLogOnly = ref(false)
const isLoading = ref(false)
const isBusy = ref(false)
const busyAction = ref('')
const isEmailConfirmOpen = ref(false)
const emailScope = ref(PAYSLIP_EMAIL_SCOPE_ALL)
let listRequestId = 0

const payslipRows = computed(() => buildRunPayslipRows(payslips.value))
const payslipCounts = computed(() => countPayslipStatuses(payslips.value))
const panelActions = computed(() => readPayslipPanelActions(props.run, payslipCounts.value))
const missingNote = computed(() => buildMissingPayslipNote(payslipCounts.value))
const emailTitle = computed(() => readEmailConfirmTitle(emailScope.value))
const emailMessage = computed(() =>
  emailScope.value === PAYSLIP_EMAIL_SCOPE_FAILED
    ? buildResendFailedMessage(props.run, payslipCounts.value)
    : buildEmailPayslipsMessage(props.run, payslipCounts.value),
)

function isHandledByHttpClient(error) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  return status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN
}

async function loadPayslips() {
  const requestId = ++listRequestId
  const runId = props.run.id
  isLoading.value = true
  try {
    const listResponse = await fetchRunPayslips(runId)
    if (requestId !== listRequestId || runId !== props.run.id) return
    payslips.value = listResponse?.payslips ?? []
    isMailLogOnly.value = listResponse?.is_mail_log_only === true
  } catch (error) {
    if (requestId !== listRequestId) return
    if (!isHandledByHttpClient(error)) toast.error(error.response?.data?.message ?? LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function runPanelAction(actionKey, performAction) {
  if (isBusy.value) return
  isBusy.value = true
  busyAction.value = actionKey
  try {
    await performAction()
  } finally {
    isBusy.value = false
    busyAction.value = ''
  }
}

function reloadAfterStaleState() {
  loadPayslips()
  emit('stale')
}

async function applyDownloadError(error) {
  const downloadOutcome = await readDownloadErrorOutcome(error, DOWNLOAD_FAILED_MESSAGE)
  if (downloadOutcome === null) return
  toast.error(downloadOutcome.message)
  if (downloadOutcome.shouldReload) reloadAfterStaleState()
}

function applyActionError(error, fallbackMessage) {
  if (isHandledByHttpClient(error)) return
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  toast.error(routedError.message || error.response?.data?.message || fallbackMessage)
  if (routedError.shouldReload || error.response?.status === HTTP_NOT_FOUND) reloadAfterStaleState()
}

async function saveRunFile() {
  try {
    const batchBlob = await downloadRunPayslipsFile(props.run.id)
    downloadBlobFile(buildRunPayslipsFileName(props.run), batchBlob)
    toast.success(ALL_DOWNLOADED_MESSAGE)
  } catch (error) {
    await applyDownloadError(error)
  }
}

async function saveRowFile(row) {
  try {
    const payslipBlob = await downloadPayslipFile(row.payslipId)
    downloadBlobFile(buildPayslipFileName(row), payslipBlob)
    toast.success(ROW_DOWNLOADED_MESSAGE)
  } catch (error) {
    await applyDownloadError(error)
  }
}

function downloadAll() {
  return runPanelAction(ACTION_DOWNLOAD_ALL, saveRunFile)
}

function downloadRow(row) {
  return runPanelAction(ACTION_ROW, () => saveRowFile(row))
}

async function queueEmails() {
  const previousPayslips = payslips.value
  try {
    const emailResponse = await sendRunPayslipEmails(props.run.id, emailScope.value)
    toast.success(buildEmailQueuedMessage(previousPayslips, emailResponse?.payslips))
    loadPayslips()
  } catch (error) {
    applyActionError(error, EMAIL_FAILED_MESSAGE)
  } finally {
    isEmailConfirmOpen.value = false
  }
}

async function queueRowResend(row) {
  try {
    await resendPayslipEmail(row.payslipId)
    toast.success(RESEND_QUEUED_MESSAGE)
    loadPayslips()
  } catch (error) {
    applyActionError(error, RESEND_FAILED_MESSAGE)
  }
}

async function queueGeneration() {
  try {
    await generateRunPayslips(props.run.id)
    toast.success(GENERATE_QUEUED_MESSAGE)
    loadPayslips()
  } catch (error) {
    applyActionError(error, GENERATE_FAILED_MESSAGE)
  }
}

function openEmailConfirm(scope) {
  emailScope.value = scope
  isEmailConfirmOpen.value = true
}

function cancelEmail() {
  if (isBusy.value) return
  isEmailConfirmOpen.value = false
}

const confirmEmail = () => runPanelAction(ACTION_EMAIL, queueEmails)
const resendRow = (row) => runPanelAction(ACTION_ROW, () => queueRowResend(row))
const generateMissing = () => runPanelAction(ACTION_GENERATE, queueGeneration)

watch([() => props.run.id, () => props.run.status], loadPayslips, { immediate: true })
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Payslips</h2>
      <div class="flex flex-wrap gap-2">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || isBusy || isLoading" @click="loadPayslips">
          <RefreshCw :size="16" aria-hidden="true" />
          Refresh
        </button>
        <button v-if="panelActions.canGenerate" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || isBusy" @click="generateMissing">
          Generate missing
        </button>
        <button v-if="panelActions.canDownloadAll" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || isBusy" @click="downloadAll">
          <Download :size="16" aria-hidden="true" />
          {{ busyAction === ACTION_DOWNLOAD_ALL ? PREPARING_LABEL : 'Download all' }}
        </button>
        <button
          v-if="panelActions.canResendFailed"
          type="button"
          :class="SECONDARY_BUTTON_CLASS"
          :disabled="isDisabled || isBusy"
          @click="openEmailConfirm(PAYSLIP_EMAIL_SCOPE_FAILED)"
        >
          Resend failed
        </button>
        <button
          v-if="panelActions.canEmail"
          type="button"
          :class="PRIMARY_BUTTON_CLASS"
          :disabled="isDisabled || isBusy"
          @click="openEmailConfirm(PAYSLIP_EMAIL_SCOPE_ALL)"
        >
          <Mail :size="16" aria-hidden="true" />
          Email payslips
        </button>
      </div>
    </div>
    <p :class="[NOTE_CLASS, 'text-ink-muted']">{{ PAYSLIP_DOWNLOAD_NOTE }}</p>
    <p v-if="missingNote" :class="[NOTE_CLASS, 'text-ink-muted']">{{ missingNote }}</p>
    <p v-if="isMailLogOnly" :class="[NOTE_CLASS, 'bg-warning-soft text-warning']">{{ MAIL_LOG_NOTE }}</p>
    <PayslipTable
      :rows="payslipRows"
      :is-loading="isLoading"
      :is-disabled="isDisabled || isBusy"
      :empty-text="EMPTY_TEXT"
      @download="downloadRow"
      @resend="resendRow"
    />
  </section>

  <ConfirmDialog
    :is-open="isEmailConfirmOpen"
    :title="emailTitle"
    :message="emailMessage"
    :confirm-label="CONFIRM_LABEL"
    :is-loading="busyAction === ACTION_EMAIL"
    @confirm="confirmEmail"
    @cancel="cancelEmail"
  />
</template>
