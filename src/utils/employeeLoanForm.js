import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { findAmountError } from '@/utils/recurringItemForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const ADJUSTMENT_REASON_MAX_LENGTH = 500

export const TYPE_REQUIRED_MESSAGE = 'Choose a loan type.'
export const AMORTIZATION_TOO_HIGH_MESSAGE = 'The amortization cannot exceed the principal.'
export const START_DATE_INVALID_MESSAGE = 'Enter a valid start date.'
export const ADJUSTMENT_ABOVE_BALANCE_MESSAGE = 'The adjustment cannot exceed the balance.'
export const REASON_REQUIRED_MESSAGE = 'The reason is required.'
export const REASON_TOO_LONG_MESSAGE = `The reason must be ${ADJUSTMENT_REASON_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyLoanForm(todayIso) {
  return { pay_item_type_id: '', principal: '', amortization: '', start_date: todayIso }
}

export function buildFormFromLoan(loan) {
  return {
    pay_item_type_id: toIdText(loan.pay_item_type?.id),
    principal: loan.principal ?? '',
    amortization: loan.amortization ?? '',
    start_date: loan.start_date ?? '',
  }
}

function findAmountErrors(loanForm) {
  const amountErrors = {}
  const principalMessage = findAmountError(loanForm?.principal)
  const amortizationMessage = findAmountError(loanForm?.amortization)
  if (principalMessage !== null) amountErrors.principal = [principalMessage]
  if (amortizationMessage !== null) amountErrors.amortization = [amortizationMessage]
  if (principalMessage !== null || amortizationMessage !== null) return amountErrors
  const isAboveCap = toCents(toText(loanForm.amortization)) > toCents(toText(loanForm.principal))
  return isAboveCap ? { amortization: [AMORTIZATION_TOO_HIGH_MESSAGE] } : amountErrors
}

export function findLoanFormErrors(loanForm) {
  const choiceErrors = {}
  if (toRecordId(loanForm?.pay_item_type_id) === null) choiceErrors.pay_item_type_id = [TYPE_REQUIRED_MESSAGE]
  if (!isRealIsoDate(toText(loanForm?.start_date))) choiceErrors.start_date = [START_DATE_INVALID_MESSAGE]
  return { ...choiceErrors, ...findAmountErrors(loanForm) }
}

function toAmountText(amountText) {
  return formatCentsAsAmount(toCents(toText(amountText)))
}

export function buildLoanPayload(loanForm) {
  return {
    pay_item_type_id: toRecordId(loanForm.pay_item_type_id),
    principal: toAmountText(loanForm.principal),
    amortization: toAmountText(loanForm.amortization),
    start_date: toText(loanForm.start_date),
  }
}

export function createAdjustmentForm() {
  return { amount: '', reason: '' }
}

function findAdjustmentAmountErrors(adjustmentForm, balanceText) {
  const amountMessage = findAmountError(adjustmentForm?.amount)
  if (amountMessage !== null) return { amount: [amountMessage] }
  const isAboveBalance = toCents(toText(adjustmentForm.amount)) > toCents(toText(balanceText))
  return isAboveBalance ? { amount: [ADJUSTMENT_ABOVE_BALANCE_MESSAGE] } : {}
}

function findReasonErrors(adjustmentForm) {
  const reasonText = toText(adjustmentForm?.reason)
  if (reasonText === '') return { reason: [REASON_REQUIRED_MESSAGE] }
  return reasonText.length > ADJUSTMENT_REASON_MAX_LENGTH ? { reason: [REASON_TOO_LONG_MESSAGE] } : {}
}

export function findAdjustmentErrors(adjustmentForm, balanceText) {
  return { ...findAdjustmentAmountErrors(adjustmentForm, balanceText), ...findReasonErrors(adjustmentForm) }
}

export function buildAdjustmentPayload(adjustmentForm) {
  return { amount: toAmountText(adjustmentForm.amount), reason: toText(adjustmentForm.reason) }
}
