<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import LoanPaymentList from '@/components/LoanPaymentList.vue'
import LoanScheduleTable from '@/components/LoanScheduleTable.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import Modal from '@/components/modal/Modal.vue'
import { fetchEmployeeLoan } from '@/services/employeeLoanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import {
  LOAN_SCHEDULE_COLUMNS,
  formatRemainingPayments,
  getLoanProgressPercent,
  getLoanStatusChip,
} from '@/utils/loanAmortizationDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const MODAL_TITLE = 'Loan details'
const SCHEDULE_TITLE = 'Remaining schedule'
const PAYMENTS_TITLE = 'Payment history'
const CANCELLED_ON_LABEL = 'Cancelled on'
const LOAD_FAILED_MESSAGE = 'Could not load the loan.'
const SKELETON_ROW_COUNT = 3
const CLOSE_LABEL = 'Close'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  loanId: { type: Number, default: null },
})

const emit = defineEmits(['close'])

const loan = ref(null)
const isLoading = ref(false)
let loanRequestId = 0

const toast = useToast()

const detailRows = computed(() => {
  if (loan.value === null) return []
  const statusLabel = getLoanStatusChip(loan.value.status).label
  const statusText = loan.value.cancelled_at
    ? `${statusLabel} (${CANCELLED_ON_LABEL} ${formatDisplayDate(loan.value.cancelled_at.slice(0, 10))})`
    : statusLabel
  return [
    { label: 'Type', value: loan.value.pay_item_type?.name ?? NO_VALUE_LABEL },
    { label: 'Principal', value: formatPeso(loan.value.principal) },
    { label: 'Amortization per pay period', value: formatPeso(loan.value.amortization) },
    { label: 'Start date', value: formatDisplayDate(loan.value.start_date) },
    { label: 'Number of payments', value: String(loan.value.number_of_payments) },
    { label: 'Remaining payments', value: formatRemainingPayments(loan.value) },
    { label: 'Balance', value: formatPeso(loan.value.balance) },
    { label: 'Paid', value: `${getLoanProgressPercent(loan.value)}%` },
    { label: 'Status', value: statusText },
  ]
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadLoan() {
  const requestId = ++loanRequestId
  loan.value = null
  isLoading.value = true
  try {
    const loanResponse = await fetchEmployeeLoan(props.loanId)
    if (requestId !== loanRequestId) return
    loan.value = loanResponse?.loan ?? null
  } catch (error) {
    if (requestId !== loanRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loanRequestId) isLoading.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (isNowOpen && props.loanId !== null) loadLoan()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="MODAL_TITLE" size="lg" @close="emit('close')">
    <SkeletonTable v-if="isLoading" :columns="LOAN_SCHEDULE_COLUMNS" :row-count="SKELETON_ROW_COUNT" />
    <div v-else-if="loan" class="space-y-4">
      <HrEmployeeDetailFields :rows="detailRows" />
      <section>
        <h3 class="mb-2 text-sm font-bold text-ink">{{ SCHEDULE_TITLE }}</h3>
        <LoanScheduleTable :loan="loan" />
      </section>
      <section>
        <h3 class="mb-2 text-sm font-bold text-ink">{{ PAYMENTS_TITLE }}</h3>
        <LoanPaymentList :loan="loan" />
      </section>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" @click="emit('close')">{{ CLOSE_LABEL }}</button>
    </template>
  </Modal>
</template>
