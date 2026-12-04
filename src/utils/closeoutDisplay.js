import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatPeso, formatPesoFromCents, toCents, toSignedCents } from '@/utils/moneyDisplay.js'
import {
  VALID_CHIP,
  VOIDED_CHIP,
  formatPaymentReference,
  getMethodLabel,
} from '@/utils/paymentDisplay.js'
import { PAYMENT_METHODS } from '@/utils/paymentForm.js'
import { ADMIN_ROLE, CASHIER_ROLE } from '@/utils/roleAccess.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const CLOSEOUT_STATUS_DRAFT = 'draft'
export const CLOSEOUT_STATUS_SUBMITTED = 'submitted'
export const CLOSEOUT_STATUS_VERIFIED = 'verified'

export const CLOSEOUT_STATUS_CHIPS = Object.freeze({
  [CLOSEOUT_STATUS_DRAFT]: Object.freeze({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' }),
  [CLOSEOUT_STATUS_SUBMITTED]: Object.freeze({ label: 'Submitted', colorClass: 'bg-warning-soft text-warning' }),
  [CLOSEOUT_STATUS_VERIFIED]: Object.freeze({ label: 'Verified', colorClass: 'bg-success-soft text-success' }),
})
export const CHANGED_AFTER_CLOSE_CHIP = Object.freeze({
  label: 'Changed after close',
  colorClass: 'bg-danger-soft text-danger',
})
export const BALANCED_CHIP = Object.freeze({ label: 'Balanced', colorClass: 'bg-success-soft text-success' })
export const OVER_CHIP = Object.freeze({ label: 'Over', colorClass: 'bg-warning-soft text-warning' })
export const SHORT_CHIP = Object.freeze({ label: 'Short', colorClass: 'bg-danger-soft text-danger' })

export const NOT_COUNTED_CAPTION = 'Not counted'
export const NO_PAYMENTS_TEXT = 'No payments'
export const NO_VOIDED_TEXT = 'None'
export const DEPOSIT_VOIDED_STATUS = 'voided'

const COUNTED_METHODS = Object.freeze(['cash', 'check'])
const AR_RANGE_SEPARATOR = ' – '
const VOIDED_SEPARATOR = ', '
const SUBMIT_LOCK_TEXT = 'Submitting locks the counts for an accountant to review.'

export const CLOSEOUT_COLUMNS = Object.freeze(
  [
    { key: 'business_date', label: 'Business date' },
    { key: 'cashier', label: 'Cashier' },
    { key: 'status', label: 'Status' },
    { key: 'counted_total', label: 'Counted' },
    { key: 'over_short', label: 'Over / short' },
    { key: 'submitted_at', label: 'Submitted' },
  ].map((column) => Object.freeze(column)),
)

export const MY_CLOSEOUT_COLUMNS = Object.freeze(
  [
    { key: 'business_date', label: 'Business date' },
    { key: 'status', label: 'Status' },
    { key: 'over_short', label: 'Over / short' },
    { key: 'submitted_at', label: 'Submitted' },
  ].map((column) => Object.freeze(column)),
)

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function getCloseoutStatusChip(status) {
  if (typeof status !== 'string') return null
  return Object.hasOwn(CLOSEOUT_STATUS_CHIPS, status) ? CLOSEOUT_STATUS_CHIPS[status] : null
}

export function getOverShortChip(overShortCents) {
  if (!Number.isSafeInteger(overShortCents)) return null
  if (overShortCents === 0) return BALANCED_CHIP
  return overShortCents > 0 ? OVER_CHIP : SHORT_CHIP
}

function formatOverShortCents(overShortCents) {
  if (overShortCents === 0) return BALANCED_CHIP.label
  const amountText = formatPesoFromCents(Math.abs(overShortCents))
  return `${overShortCents > 0 ? OVER_CHIP.label : SHORT_CHIP.label} ${amountText}`
}

export function formatOverShort(overShortValue) {
  const overShortCents = toSignedCents(overShortValue)
  if (overShortCents === null) return NO_VALUE_LABEL
  return formatOverShortCents(overShortCents)
}

export function readExpectedDrawerCents(closeout) {
  return toCents(closeout?.expected_cash_check_total) ?? 0
}

export function readCountedCents(closeout) {
  return toCents(closeout?.counted_total) ?? 0
}

export function readOverShortCents(closeout) {
  return toSignedCents(closeout?.over_short) ?? 0
}

function readMethodTotals(expectedTotals, method) {
  const methodTotals = expectedTotals?.[method]
  return isRecordObject(methodTotals) ? methodTotals : { count: 0, total: '0.00' }
}

function buildExpectedRow(closeout, paymentMethod) {
  const method = paymentMethod.value
  const methodTotals = readMethodTotals(closeout?.expected, method)
  const expectedRow = {
    key: method,
    label: getMethodLabel(method),
    count: methodTotals.count ?? 0,
    totalText: formatPeso(methodTotals.total),
    isCounted: COUNTED_METHODS.includes(method),
  }
  if (!isRecordObject(closeout?.live_expected)) return expectedRow
  const nowTotals = readMethodTotals(closeout.live_expected, method)
  return { ...expectedRow, nowCount: nowTotals.count ?? 0, nowTotalText: formatPeso(nowTotals.total) }
}

export function buildExpectedRows(closeout) {
  return PAYMENT_METHODS.map((paymentMethod) => buildExpectedRow(closeout, paymentMethod))
}

function buildArRangeText(arRange) {
  if (!isRecordObject(arRange)) return NO_PAYMENTS_TEXT
  return `${arRange.first}${AR_RANGE_SEPARATOR}${arRange.last}`
}

function buildVoidedArText(voidedArNumbers) {
  if (!Array.isArray(voidedArNumbers) || voidedArNumbers.length === 0) return NO_VOIDED_TEXT
  return voidedArNumbers.join(VOIDED_SEPARATOR)
}

export function buildCloseoutReportItems(closeout) {
  return {
    cashierName: closeout?.cashier?.name ?? NO_VALUE_LABEL,
    dateText: formatDisplayDate(closeout?.business_date) ?? NO_VALUE_LABEL,
    arRangeText: buildArRangeText(closeout?.ar_range),
    voidedArText: buildVoidedArText(closeout?.voided_ar_numbers),
    submittedByText: closeout?.submitted_by?.name ?? '',
    verifiedByText: closeout?.verified_by?.name ?? '',
  }
}

export function buildNonCashReferenceRows(closeout) {
  const nonCashPayments = closeout?.non_cash_payments
  if (!Array.isArray(nonCashPayments)) return []
  return nonCashPayments.map((nonCashPayment) => ({
    key: nonCashPayment.ar_number,
    arNumber: nonCashPayment.ar_number,
    methodLabel: getMethodLabel(nonCashPayment.method),
    referenceText: formatPaymentReference(nonCashPayment.reference_no),
    amountText: formatPeso(nonCashPayment.amount),
  }))
}

export function buildCloseoutDepositRows(closeout) {
  const deposits = closeout?.deposits
  if (!Array.isArray(deposits)) return []
  return deposits.map((deposit) => ({
    key: deposit.id,
    depositId: deposit.id,
    numberText: deposit.deposit_number,
    dateText: formatDisplayDate(deposit.deposit_date),
    cashText: formatPeso(deposit.cash_amount),
    checkText: formatPeso(deposit.check_amount),
    amountText: formatPeso(deposit.amount),
    statusChip: deposit.status === DEPOSIT_VOIDED_STATUS ? VOIDED_CHIP : VALID_CHIP,
  }))
}

function buildHistoryLine(label, stamp) {
  const byText = stamp.by?.name ? ` by ${stamp.by.name}` : ''
  return `${label} ${formatTimestampDate(stamp.at)}${byText}`
}

export function buildCloseoutHistoryLines(closeout) {
  const historyLines = []
  if (closeout?.submitted_at) {
    historyLines.push(buildHistoryLine('Submitted', { at: closeout.submitted_at, by: closeout.submitted_by }))
  }
  if (closeout?.verified_at) {
    historyLines.push(buildHistoryLine('Verified', { at: closeout.verified_at, by: closeout.verified_by }))
  }
  if (closeout?.reopened_at) {
    const reopenedLine = buildHistoryLine('Reopened', { at: closeout.reopened_at, by: closeout.reopened_by })
    historyLines.push(`${reopenedLine}. Reason: ${closeout.reopen_reason}`)
  }
  return historyLines
}

export function isCloseoutClosed(closeout) {
  return closeout?.is_closed === true
}

export function isDayCloseGated(userRoles) {
  if (!Array.isArray(userRoles)) return false
  return userRoles.includes(CASHIER_ROLE) && !userRoles.includes(ADMIN_ROLE)
}

export function buildDayClosedText(businessDate) {
  return `Day closed: collections for ${formatDisplayDate(businessDate)} are closed. Recording and voiding payments dated that day is locked; ask an admin for corrections.`
}

export function buildSubmitConfirmText(overShortCents) {
  if (!Number.isSafeInteger(overShortCents) || overShortCents === 0) return `Submit this day-end? ${SUBMIT_LOCK_TEXT}`
  const differenceText = formatOverShortCents(overShortCents).toLowerCase()
  return `Submit this day-end with a difference of ${differenceText}? ${SUBMIT_LOCK_TEXT}`
}

export function buildVerifyConfirmText(closeout) {
  const verifyText = `Verify the day-end for ${formatDisplayDate(closeout?.business_date)}? It then becomes available for bank deposit.`
  const overShortCents = toSignedCents(closeout?.over_short)
  if (overShortCents === null || overShortCents === 0) return verifyText
  return `${verifyText} The over/short difference is posted to the journal.`
}
