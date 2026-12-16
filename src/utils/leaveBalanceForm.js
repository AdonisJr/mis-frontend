import { formatCentsAsAmount, toSignedCents } from '@/utils/moneyDisplay.js'
import { LEAVE_TYPE_REQUIRED_MESSAGE } from '@/utils/leaveRequestForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import { findRequestEmployeeErrors, findRequestReasonErrors } from '@/utils/timeCorrectionForm.js'

const AMOUNT_PATTERN = /^-?\d{1,3}(\.\d{1,2})?$/
const YEAR_PATTERN = /^\d{4}$/
const AMOUNT_LIMIT_HUNDREDTHS = 36600
const CARRY_OVER_YEAR_COUNT = 10
const EARLIEST_CARRY_OVER_YEAR = 2000

export const ADJUSTMENT_AMOUNT_MESSAGE = 'Enter days from -366 to 366 with at most 2 decimals.'
export const ZERO_AMOUNT_MESSAGE = 'The amount cannot be zero.'
export const NEGATIVE_MESSAGE = 'The adjustment would make the balance negative.'
export const NO_BALANCE_MESSAGE = 'This leave type has no balance.'
export const YEAR_NOT_ENDED_MESSAGE = 'Carry-over runs only for a year that has ended.'
export const PENDING_WARNING_MESSAGE = 'Pending requests would no longer fit this balance.'
export const YEAR_REQUIRED_MESSAGE = 'Choose a year.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createLeaveAdjustmentForm(balanceRow, yearText) {
  return {
    employee_id: toIdText(balanceRow?.employeeId),
    leave_type_id: toIdText(balanceRow?.leaveTypeId),
    year: yearText,
    amount: '',
    reason: '',
  }
}

function parseAmountHundredths(amountText) {
  if (!AMOUNT_PATTERN.test(amountText)) return null
  const hundredths = toSignedCents(amountText)
  if (hundredths === null || Math.abs(hundredths) > AMOUNT_LIMIT_HUNDREDTHS) return null
  return hundredths
}

function findAmountErrors(adjustmentForm, adjustmentContext) {
  const amountHundredths = parseAmountHundredths(toText(adjustmentForm?.amount))
  if (amountHundredths === null) return { amount: [ADJUSTMENT_AMOUNT_MESSAGE] }
  if (amountHundredths === 0) return { amount: [ZERO_AMOUNT_MESSAGE] }
  const availableHundredths = toSignedCents(adjustmentContext?.availableText)
  if (availableHundredths === null) return {}
  return availableHundredths + amountHundredths < 0 ? { amount: [NEGATIVE_MESSAGE] } : {}
}

function findTypeErrors(adjustmentForm, adjustmentContext) {
  if (toRecordId(adjustmentForm?.leave_type_id) === null) return { leave_type_id: [LEAVE_TYPE_REQUIRED_MESSAGE] }
  return adjustmentContext?.isBalanceBased === false ? { leave_type_id: [NO_BALANCE_MESSAGE] } : {}
}

function findYearErrors(adjustmentForm) {
  return YEAR_PATTERN.test(toText(adjustmentForm?.year)) ? {} : { year: [YEAR_REQUIRED_MESSAGE] }
}

export function findLeaveAdjustmentErrors(adjustmentForm, adjustmentContext) {
  return {
    ...findRequestEmployeeErrors(adjustmentForm),
    ...findTypeErrors(adjustmentForm, adjustmentContext),
    ...findYearErrors(adjustmentForm),
    ...findAmountErrors(adjustmentForm, adjustmentContext),
    ...findRequestReasonErrors(adjustmentForm),
  }
}

export function findPendingWarning(adjustmentForm, adjustmentContext) {
  const amountHundredths = parseAmountHundredths(toText(adjustmentForm?.amount))
  const availableHundredths = toSignedCents(adjustmentContext?.availableText)
  const pendingHundredths = toSignedCents(adjustmentContext?.pendingText)
  if (amountHundredths === null || availableHundredths === null || pendingHundredths === null) return ''
  return availableHundredths + amountHundredths < pendingHundredths ? PENDING_WARNING_MESSAGE : ''
}

function formatSignedAmount(hundredths) {
  return hundredths < 0 ? `-${formatCentsAsAmount(-hundredths)}` : formatCentsAsAmount(hundredths)
}

export function buildLeaveAdjustmentPayload(adjustmentForm) {
  return {
    employee_id: toRecordId(adjustmentForm.employee_id),
    leave_type_id: toRecordId(adjustmentForm.leave_type_id),
    year: Number(toText(adjustmentForm.year)),
    amount: formatSignedAmount(toSignedCents(toText(adjustmentForm.amount))),
    reason: toText(adjustmentForm.reason),
  }
}

export function listCarryOverYearOptions(currentYear) {
  const latestYear = Number(currentYear) - 1
  return Array.from({ length: CARRY_OVER_YEAR_COUNT }, (_unused, index) => latestYear - index)
    .filter((yearNumber) => yearNumber >= EARLIEST_CARRY_OVER_YEAR)
    .map(String)
}

export function findCarryOverErrors(fromYearText, currentYear) {
  const yearText = toText(fromYearText)
  if (!YEAR_PATTERN.test(yearText)) return { from_year: [YEAR_REQUIRED_MESSAGE] }
  return Number(yearText) < Number(currentYear) ? {} : { from_year: [YEAR_NOT_ENDED_MESSAGE] }
}
