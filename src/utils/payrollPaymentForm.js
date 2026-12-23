import { PAYMENT_REFERENCE_MAX_LENGTH } from '@/utils/paymentForm.js'
import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export { PAYMENT_REFERENCE_MAX_LENGTH }

export const PAYMENT_DATE_INVALID_MESSAGE = 'Enter a valid payment date.'
export const PAYMENT_DATE_BEFORE_PAY_DATE_MESSAGE = 'The payment date cannot be before the pay date.'
export const PAYMENT_DATE_FUTURE_MESSAGE = 'The payment date cannot be in the future.'
export const PAYMENT_REFERENCE_LENGTH_MESSAGE = `The bank reference must be at most ${PAYMENT_REFERENCE_MAX_LENGTH} characters.`

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createPaymentForm(run, todayIso) {
  return { payment_date: todayIso, bank_account_id: '', bank_reference: '', payDate: run?.pay_date ?? '', today: todayIso }
}

export function applyDefaultPaymentAccount(paymentForm, defaultAccountId) {
  if (paymentForm.bank_account_id !== '') return paymentForm
  return { ...paymentForm, bank_account_id: toIdText(defaultAccountId) }
}

function findPaymentDateError(paymentForm) {
  const paymentDate = toTrimmedText(paymentForm.payment_date)
  if (!isRealIsoDate(paymentDate)) return PAYMENT_DATE_INVALID_MESSAGE
  if (paymentForm.payDate !== '' && paymentDate < paymentForm.payDate) return PAYMENT_DATE_BEFORE_PAY_DATE_MESSAGE
  if (paymentForm.today !== '' && paymentDate > paymentForm.today) return PAYMENT_DATE_FUTURE_MESSAGE
  return ''
}

export function findPaymentFormErrors(paymentForm) {
  const fieldErrors = {}
  const dateError = findPaymentDateError(paymentForm)
  if (dateError !== '') fieldErrors.payment_date = [dateError]
  if (toTrimmedText(paymentForm.bank_reference).length > PAYMENT_REFERENCE_MAX_LENGTH) {
    fieldErrors.bank_reference = [PAYMENT_REFERENCE_LENGTH_MESSAGE]
  }
  return fieldErrors
}

export function buildPaymentPayload(paymentForm) {
  const paymentPayload = { payment_date: toTrimmedText(paymentForm.payment_date) }
  const bankAccountId = toRecordId(paymentForm.bank_account_id)
  if (bankAccountId !== null) paymentPayload.bank_account_id = bankAccountId
  const bankReference = toTrimmedText(paymentForm.bank_reference)
  paymentPayload.bank_reference = bankReference === '' ? null : bankReference
  return paymentPayload
}

export function buildLinePaymentPayload(paymentForm, lineIds) {
  return { ...buildPaymentPayload(paymentForm), line_ids: lineIds }
}
