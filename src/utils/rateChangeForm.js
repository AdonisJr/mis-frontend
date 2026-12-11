import { AMOUNT_MAX_CENTS, formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'

export const RATE_REASON_MAX_LENGTH = 500
export const APPROVED_BY_MAX_LENGTH = 150
export const RATE_INVALID_MESSAGE = 'Enter a rate above 0 with at most 2 decimals.'
export const EFFECTIVE_DATE_REQUIRED_MESSAGE = 'The effective date is required.'
export const EFFECTIVE_DATE_ORDER_MESSAGE = 'The effective date must be after the latest rate change.'
export const REASON_REQUIRED_MESSAGE = 'The reason is required.'
export const REASON_TOO_LONG_MESSAGE = `The reason must be ${RATE_REASON_MAX_LENGTH} characters or fewer.`
export const APPROVED_BY_TOO_LONG_MESSAGE = `Approved by must be ${APPROVED_BY_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createRateChangeForm(todayIso) {
  return { rate: '', effective_date: todayIso, reason: '', approved_by: '' }
}

function findRateErrors(rateForm) {
  const rateCents = toCents(toText(rateForm?.rate))
  const isValidRate = rateCents !== null && rateCents > 0 && rateCents <= AMOUNT_MAX_CENTS
  return isValidRate ? {} : { rate: [RATE_INVALID_MESSAGE] }
}

function findDateErrors(rateForm, latestEffectiveDate) {
  const effectiveDate = toText(rateForm?.effective_date)
  if (effectiveDate === '') return { effective_date: [EFFECTIVE_DATE_REQUIRED_MESSAGE] }
  const isAfterLatest = latestEffectiveDate === null || effectiveDate > latestEffectiveDate
  return isAfterLatest ? {} : { effective_date: [EFFECTIVE_DATE_ORDER_MESSAGE] }
}

function findTextErrors(rateForm) {
  const textErrors = {}
  const reasonText = toText(rateForm?.reason)
  if (reasonText === '') textErrors.reason = [REASON_REQUIRED_MESSAGE]
  if (reasonText.length > RATE_REASON_MAX_LENGTH) textErrors.reason = [REASON_TOO_LONG_MESSAGE]
  if (toText(rateForm?.approved_by).length > APPROVED_BY_MAX_LENGTH) textErrors.approved_by = [APPROVED_BY_TOO_LONG_MESSAGE]
  return textErrors
}

export function findRateChangeErrors(rateForm, latestEffectiveDate) {
  return {
    ...findRateErrors(rateForm),
    ...findDateErrors(rateForm, latestEffectiveDate ?? null),
    ...findTextErrors(rateForm),
  }
}

export function buildRateChangePayload(rateForm) {
  const approvedBy = toText(rateForm.approved_by)
  return {
    rate: formatCentsAsAmount(toCents(toText(rateForm.rate))),
    effective_date: toText(rateForm.effective_date),
    reason: toText(rateForm.reason),
    approved_by: approvedBy === '' ? null : approvedBy,
  }
}
