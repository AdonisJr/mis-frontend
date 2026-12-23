<script setup>
import { computed, ref } from 'vue'
import { Download } from '@lucide/vue'
import { useToast } from 'vue-toastification'
import DataTable from '@/components/DataTable.vue'
import { downloadPayrollBankFile } from '@/services/payrollRunService.js'
import { downloadBlobFile } from '@/utils/csvExport.js'
import { readDownloadErrorOutcome } from '@/utils/fileDownloadError.js'
import {
  PAYROLL_PAYMENT_COLUMNS,
  buildBankFileName,
  buildPaymentRows,
  readRunActions,
} from '@/utils/payrollRunDisplay.js'

const ROW_KEY = 'key'
const EMPTY_TEXT = 'No payments recorded yet.'
const DOWNLOAD_NOTE = 'Each download is logged in the history of every employee in the file.'
const DOWNLOAD_FAILED_MESSAGE = 'Could not download the bank file.'
const DOWNLOADED_MESSAGE = 'Bank file downloaded.'
const AMOUNT_CELL_CLASS = 'block whitespace-nowrap text-right tabular-nums'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  run: { type: Object, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['stale'])

const toast = useToast()

const isDownloading = ref(false)

const canDownloadBankFile = computed(() => readRunActions(props.run).canDownloadBankFile)
const paymentRows = computed(() => buildPaymentRows(props.run.payments))

async function applyDownloadError(error) {
  const downloadOutcome = await readDownloadErrorOutcome(error, DOWNLOAD_FAILED_MESSAGE)
  if (downloadOutcome === null) return
  toast.error(downloadOutcome.message)
  if (downloadOutcome.shouldReload) emit('stale')
}

async function downloadBankFile() {
  if (isDownloading.value) return
  isDownloading.value = true
  try {
    const bankFileBlob = await downloadPayrollBankFile(props.run.id)
    downloadBlobFile(buildBankFileName(props.run), bankFileBlob)
    toast.success(DOWNLOADED_MESSAGE)
  } catch (error) {
    await applyDownloadError(error)
  } finally {
    isDownloading.value = false
  }
}
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Payments</h2>
      <button v-if="canDownloadBankFile" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled || isDownloading" @click="downloadBankFile">
        <Download :size="16" aria-hidden="true" />
        {{ isDownloading ? 'Downloading…' : 'Download bank file' }}
      </button>
    </div>
    <p v-if="canDownloadBankFile" class="border-b border-line px-4 py-2 text-xs text-ink-muted">{{ DOWNLOAD_NOTE }}</p>
    <DataTable :columns="PAYROLL_PAYMENT_COLUMNS" :rows="paymentRows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT">
      <template #cell-amount="{ row }">
        <span :class="AMOUNT_CELL_CLASS">{{ row.amountText }}</span>
      </template>
    </DataTable>
  </section>
</template>
