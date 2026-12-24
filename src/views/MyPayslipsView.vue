<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { downloadMyPayslipFile, fetchMyPayslips, fetchMyProfile } from '@/services/meService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import { downloadBlobFile } from '@/utils/csvExport.js'
import { readDownloadErrorOutcome } from '@/utils/fileDownloadError.js'
import {
  EMPLOYEE_PAYSLIP_COLUMNS,
  buildEmployeePayslipRows,
  buildPayslipFileName,
} from '@/utils/payslipDisplay.js'
import { NO_RECORD_TEXT } from '@/utils/selfServiceDisplay.js'

const ROW_KEY = 'key'
const PAGE_TITLE = 'Payslips of posted payroll runs'
const EMPTY_TEXT = 'No payslips yet.'
const LOAD_FAILED_MESSAGE = 'Could not load your payslips.'
const DOWNLOAD_FAILED_MESSAGE = 'Could not download the payslip.'
const DOWNLOADED_MESSAGE = 'Payslip downloaded.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const payslips = ref([])
const failureText = ref('')
const isLoading = ref(false)
const isDownloading = ref(false)
let listRequestId = 0

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

const payslipRows = computed(() => buildEmployeePayslipRows(payslips.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadPayslips() {
  const requestId = ++listRequestId
  isLoading.value = true
  failureText.value = ''
  try {
    const profileResponse = await fetchMyProfile()
    selfProfileStore.replaceProfile(profileResponse?.profile)
    const listResponse = await fetchMyPayslips()
    if (requestId !== listRequestId) return
    payslips.value = listResponse?.payslips ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    payslips.value = []
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : LOAD_FAILED_MESSAGE
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function applyDownloadError(error) {
  const downloadOutcome = await readDownloadErrorOutcome(error, DOWNLOAD_FAILED_MESSAGE)
  if (downloadOutcome === null) return
  toast.error(downloadOutcome.message)
  if (downloadOutcome.shouldReload) loadPayslips()
}

async function downloadRow(row) {
  if (isDownloading.value) return
  isDownloading.value = true
  try {
    const payslipBlob = await downloadMyPayslipFile(row.payslipId)
    downloadBlobFile(buildPayslipFileName(row), payslipBlob)
    toast.success(DOWNLOADED_MESSAGE)
  } catch (error) {
    await applyDownloadError(error)
  } finally {
    isDownloading.value = false
  }
}

onMounted(loadPayslips)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PAGE_TITLE }}</h2>
    </div>
    <p v-if="failureText" class="px-4 py-6 text-sm text-ink-muted" role="status">{{ failureText }}</p>
    <DataTable v-else :columns="EMPLOYEE_PAYSLIP_COLUMNS" :rows="payslipRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-run="{ row }"><span class="font-semibold">{{ row.runText }}</span></template>
      <template #cell-period="{ row }">{{ row.periodText }}</template>
      <template #cell-pay_date="{ row }"><span class="whitespace-nowrap tabular-nums">{{ row.payDateText }}</span></template>
      <template #cell-net="{ row }"><span class="whitespace-nowrap font-bold tabular-nums">{{ row.netText }}</span></template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex justify-end">
          <button
            v-if="row.canDownload"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            :disabled="isDownloading"
            :aria-label="`Download payslip ${row.runText}`"
            @click="downloadRow(row)"
          >
            Download
          </button>
        </div>
      </template>
    </DataTable>
  </section>
</template>
