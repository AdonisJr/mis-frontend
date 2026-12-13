<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import LeaveEntryList from '@/components/LeaveEntryList.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchLeaveBalance } from '@/services/leaveBalanceService.js'
import { LEAVE_BALANCE_COLUMNS, buildEmployeeBalanceRows, buildLeaveEntryRows } from '@/utils/leaveBalanceDisplay.js'

const MODAL_TITLE = 'Balance history'
const LOAD_FAILED_MESSAGE = 'Could not load the balance history.'
const LOADING_TEXT = 'Loading the balance history…'
const SUMMARY_COLUMNS = Object.freeze(LEAVE_BALANCE_COLUMNS.slice(2))
const TERM_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  balanceId: { type: Number, default: null },
})

const emit = defineEmits(['close'])

const detail = ref(null)
const isLoading = ref(false)
let detailRequestId = 0

const toast = useToast()

const summaryRow = computed(() => {
  if (detail.value === null) return null
  return buildEmployeeBalanceRows({ employee: detail.value.employee, balances: [detail.value] })[0]
})
const entryRows = computed(() => buildLeaveEntryRows(detail.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDetail() {
  const requestId = ++detailRequestId
  isLoading.value = true
  detail.value = null
  try {
    const detailResponse = await fetchLeaveBalance(props.balanceId)
    if (requestId !== detailRequestId) return
    detail.value = detailResponse?.leave_balance ?? null
  } catch (error) {
    if (requestId !== detailRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === detailRequestId) isLoading.value = false
  }
}

watch(
  () => `${props.balanceId}-${props.isOpen}`,
  () => {
    if (props.isOpen && props.balanceId !== null) loadDetail()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="emit('close')">
    <p v-if="detail === null" class="text-sm text-ink-muted" role="status">{{ isLoading ? LOADING_TEXT : LOAD_FAILED_MESSAGE }}</p>
    <div v-else class="space-y-4">
      <div>
        <p class="text-sm font-semibold text-ink">{{ summaryRow.employeeName }}</p>
        <p class="text-sm text-ink-muted">
          {{ summaryRow.type }} · <span class="tabular-nums">{{ detail.year }}</span>
        </p>
      </div>
      <dl class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
        <div v-for="summaryColumn in SUMMARY_COLUMNS" :key="summaryColumn.key">
          <dt :class="TERM_CLASS">{{ summaryColumn.label }}</dt>
          <dd class="tabular-nums text-ink">{{ summaryRow[summaryColumn.key] }}</dd>
        </div>
      </dl>
      <div>
        <h3 class="mb-1 text-sm font-bold text-ink">Ledger</h3>
        <LeaveEntryList :rows="entryRows" />
      </div>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="emit('close')">Close</button>
    </template>
  </Modal>
</template>
