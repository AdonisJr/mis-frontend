<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import EmployeeLoanRowActions from '@/components/EmployeeLoanRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import EmployeeLoanAdjustModalView from '@/views/EmployeeLoanAdjustModalView.vue'
import EmployeeLoanDetailModalView from '@/views/EmployeeLoanDetailModalView.vue'
import EmployeeLoanFormModalView from '@/views/EmployeeLoanFormModalView.vue'
import { cancelEmployeeLoan, fetchEmployeeLoans } from '@/services/employeeLoanService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchPayItemTypes } from '@/services/payItemTypeService.js'
import {
  LOAN_COLUMNS,
  buildLoanCancelMessage,
  formatRemainingPayments,
  getLoanProgressPercent,
  getLoanStatusChip,
} from '@/utils/loanAmortizationDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { buildPayItemTypeOptionLabel, listLoanTypeOptions } from '@/utils/payItemTypeDisplay.js'

const PANEL_TITLE = 'Loans'
const ADD_LABEL = 'Add loan'
const EMPTY_TEXT = 'No loans yet.'
const CANCEL_TITLE = 'Cancel loan'
const CANCEL_CONFIRM_LABEL = 'Cancel loan'
const ROW_KEY = 'id'
const DEDUCTION_KIND = 'deduction'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const LOAD_FAILED_MESSAGE = 'Could not load the loans.'
const TYPES_FAILED_MESSAGE = 'Could not load the loan types.'
const CANCEL_SUCCESS_MESSAGE = 'Loan cancelled.'
const CANCEL_FAILED_MESSAGE = 'Could not cancel the loan.'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const loans = ref([])
const payItemTypes = ref([])
const isLoading = ref(false)
const isFormOpen = ref(false)
const editingLoan = ref(null)
const viewingLoanId = ref(null)
const adjustingLoan = ref(null)
const cancellingLoan = ref(null)
const isCancelling = ref(false)
let listRequestId = 0

const toast = useToast()

const typeOptions = computed(() =>
  listLoanTypeOptions(payItemTypes.value).map((payItemType) => ({
    value: String(payItemType.id),
    label: buildPayItemTypeOptionLabel(payItemType),
  })),
)
const isDetailOpen = computed(() => viewingLoanId.value !== null)
const isAdjustOpen = computed(() => adjustingLoan.value !== null)
const isCancelConfirmOpen = computed(() => cancellingLoan.value !== null)
const cancelMessage = computed(() => (cancellingLoan.value === null ? '' : buildLoanCancelMessage(cancellingLoan.value)))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadLoans() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchEmployeeLoans(props.employeeId)
    if (requestId !== listRequestId) return
    loans.value = listResponse?.loans ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

async function loadPayItemTypes() {
  try {
    const typeResponse = await fetchPayItemTypes({ kind: DEDUCTION_KIND })
    payItemTypes.value = typeResponse?.pay_item_types ?? []
  } catch (error) {
    toastRequestError(error, TYPES_FAILED_MESSAGE)
  }
}

function openCreateForm() {
  editingLoan.value = null
  isFormOpen.value = true
}

function openEditForm(loan) {
  editingLoan.value = loan
  isFormOpen.value = true
}

function handleSaved() {
  isFormOpen.value = false
  loadLoans()
}

function handleAdjusted() {
  adjustingLoan.value = null
  loadLoans()
}

function cancelCancellation() {
  if (isCancelling.value) return
  cancellingLoan.value = null
}

async function confirmCancellation() {
  if (isCancelling.value || !cancellingLoan.value) return
  isCancelling.value = true
  try {
    await cancelEmployeeLoan(cancellingLoan.value.id)
    toast.success(CANCEL_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, CANCEL_FAILED_MESSAGE)
  } finally {
    isCancelling.value = false
    cancellingLoan.value = null
    loadLoans()
  }
}

watch(() => props.employeeId, loadLoans)
onMounted(() => {
  loadPayItemTypes()
  loadLoans()
})
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">{{ PANEL_TITLE }}</h2>
      <button v-if="!isReadOnly" type="button" :class="PRIMARY_BUTTON_CLASS" @click="openCreateForm">
        <Plus :size="16" aria-hidden="true" />
        {{ ADD_LABEL }}
      </button>
    </div>
    <DataTable :columns="LOAN_COLUMNS" :rows="loans" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-type="{ row }"><span class="font-semibold">{{ row.pay_item_type.name }}</span></template>
      <template #cell-principal="{ row }"><span class="whitespace-nowrap tabular-nums">{{ formatPeso(row.principal) }}</span></template>
      <template #cell-amortization="{ row }"><span class="whitespace-nowrap tabular-nums">{{ formatPeso(row.amortization) }}</span></template>
      <template #cell-balance="{ row }"><span class="whitespace-nowrap tabular-nums">{{ formatPeso(row.balance) }}</span></template>
      <template #cell-progress="{ row }">
        <span class="tabular-nums">{{ getLoanProgressPercent(row) }}%</span>
        <span class="block text-xs text-ink-muted">{{ formatRemainingPayments(row) }}</span>
      </template>
      <template #cell-status="{ row }">
        <span :class="[CHIP_CLASS, getLoanStatusChip(row.status).colorClass]">{{ getLoanStatusChip(row.status).label }}</span>
      </template>
      <template #actions="{ row }">
        <EmployeeLoanRowActions
          :loan="row"
          :is-read-only="isReadOnly"
          @view="viewingLoanId = row.id"
          @edit="openEditForm(row)"
          @adjust="adjustingLoan = row"
          @cancel="cancellingLoan = row"
        />
      </template>
    </DataTable>

    <EmployeeLoanFormModalView
      :is-open="isFormOpen"
      :employee-id="employeeId"
      :loan="editingLoan"
      :type-options="typeOptions"
      @close="isFormOpen = false"
      @saved="handleSaved"
    />
    <EmployeeLoanDetailModalView :is-open="isDetailOpen" :loan-id="viewingLoanId" @close="viewingLoanId = null" />
    <EmployeeLoanAdjustModalView :is-open="isAdjustOpen" :loan="adjustingLoan" @close="adjustingLoan = null" @saved="handleAdjusted" />

    <ConfirmDialog
      :is-open="isCancelConfirmOpen"
      :title="CANCEL_TITLE"
      :message="cancelMessage"
      :confirm-label="CANCEL_CONFIRM_LABEL"
      is-destructive
      :is-loading="isCancelling"
      @confirm="confirmCancellation"
      @cancel="cancelCancellation"
    />
  </div>
</template>
