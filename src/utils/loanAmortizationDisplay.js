import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatPeso, formatPesoFromCents, toCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

const LOAN_STATUS_ACTIVE = 'active'
const PERCENT_FULL = 100
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'

const STATUS_CHIPS = Object.freeze({
  active: Object.freeze({ label: 'Active', colorClass: 'bg-success-soft text-success' }),
  paid: Object.freeze({ label: 'Paid', colorClass: NEUTRAL_CHIP_CLASS }),
  cancelled: Object.freeze({ label: 'Cancelled', colorClass: 'bg-danger-soft text-danger' }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })

// mirrors be LoanPayment sources
export const PAYMENT_SOURCE_LABELS = Object.freeze({
  payroll: 'Payroll',
  manual_adjustment: 'Manual adjustment',
})

export const LOAN_COLUMNS = freezeEntries([
  { key: 'type', label: 'Type' },
  { key: 'principal', label: 'Principal' },
  { key: 'amortization', label: 'Per pay period' },
  { key: 'balance', label: 'Balance' },
  { key: 'progress', label: 'Paid' },
  { key: 'status', label: 'Status' },
])

export const LOAN_SCHEDULE_COLUMNS = freezeEntries([
  { key: 'sequence', label: '#' },
  { key: 'amount', label: 'Amount' },
  { key: 'balance_after', label: 'Balance after' },
])

export const LOAN_PAYMENT_COLUMNS = freezeEntries([
  { key: 'date', label: 'Date' },
  { key: 'source', label: 'Source' },
  { key: 'amount', label: 'Amount' },
  { key: 'reason', label: 'Reason' },
  { key: 'recorded_by', label: 'Recorded by' },
])

export function getLoanStatusChip(status) {
  return STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

export function isActiveLoan(loan) {
  return loan?.status === LOAN_STATUS_ACTIVE
}

export function formatRemainingPayments(loan) {
  if (!isActiveLoan(loan)) return NO_VALUE_LABEL
  return `${loan.remaining_payments} of ${loan.number_of_payments} payments left`
}

export function getLoanProgressPercent(loan) {
  const principalCents = toCents(loan?.principal)
  const balanceCents = toCents(loan?.balance)
  if (principalCents === null || balanceCents === null || principalCents === 0 || balanceCents > principalCents) return 0
  return Math.floor(((principalCents - balanceCents) * PERCENT_FULL) / principalCents)
}

export function buildLoanScheduleRows(loan) {
  const scheduleRows = loan?.schedule
  if (!Array.isArray(scheduleRows)) return []
  const amortizationCents = toCents(loan.amortization)
  const lastIndex = scheduleRows.length - 1
  return scheduleRows.map((scheduleRow, rowIndex) => ({
    key: `schedule-${scheduleRow.sequence}`,
    sequence: scheduleRow.sequence,
    amountText: formatPeso(scheduleRow.amount),
    balanceAfterText: formatPeso(scheduleRow.balance_after),
    isCapped: rowIndex === lastIndex && toCents(scheduleRow.amount) < amortizationCents,
  }))
}

function formatPaymentDate(payment) {
  return payment.paid_on ? formatDisplayDate(payment.paid_on) : NO_VALUE_LABEL
}

function buildPaymentRow(payment) {
  return {
    key: `payment-${payment.id}`,
    dateText: formatPaymentDate(payment),
    sourceText: PAYMENT_SOURCE_LABELS[payment.source] ?? NO_VALUE_LABEL,
    amountText: formatPeso(payment.amount),
    reasonText: payment.reason ? payment.reason : NO_VALUE_LABEL,
    recordedByText: payment.recorded_by?.name ? payment.recorded_by.name : NO_VALUE_LABEL,
  }
}

// be sends payments id asc, so the list is reversed to show the newest first
export function buildLoanPaymentRows(loan) {
  if (!Array.isArray(loan?.payments)) return []
  return [...loan.payments].reverse().map(buildPaymentRow)
}

export function buildLoanTermsPreview(principalText, amortizationText) {
  const principalCents = toCents(String(principalText ?? '').trim())
  const amortizationCents = toCents(String(amortizationText ?? '').trim())
  const isValidTerms = principalCents !== null && amortizationCents !== null && amortizationCents > 0
  if (!isValidTerms || principalCents === 0 || amortizationCents > principalCents) return null
  const paymentCount = Math.ceil(principalCents / amortizationCents)
  const finalCents = principalCents - amortizationCents * (paymentCount - 1)
  return { paymentCount, finalAmountText: formatPesoFromCents(finalCents) }
}

export function buildLoanCancelMessage(loan) {
  return `Cancel this ${loan?.pay_item_type?.name ?? 'loan'}? Payroll stops deducting it and the remaining balance is not collected.`
}
