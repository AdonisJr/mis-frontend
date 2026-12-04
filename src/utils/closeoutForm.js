import {
  buildDenominationPayload,
  computeCountedCashCents,
  createDenominationCounts,
  findDenominationErrors,
  toQuantity,
  DENOMINATIONS,
} from '@/utils/closeoutDenominations.js'
import { readExpectedDrawerCents } from '@/utils/closeoutDisplay.js'
import { formatCentsAsAmount, toCents, toSignedCents } from '@/utils/moneyDisplay.js'

export const REMARK_MAX_LENGTH = 500
export const REASON_MAX_LENGTH = 500
export const REMARK_REQUIRED_MESSAGE = 'A remark is required when the count is over or short.'
export const REMARK_LENGTH_MESSAGE = `The remark must be at most ${REMARK_MAX_LENGTH} characters.`
export const CHECK_TOTAL_INVALID_MESSAGE = 'Enter the check total with up to 2 decimals.'
export const DATE_PAST_MESSAGE = 'Pick a date on or before today.'
export const DATE_INVALID_MESSAGE = 'Enter a valid date.'
export const REOPEN_REASON_REQUIRED_MESSAGE = 'Enter the reason for reopening.'
export const REOPEN_REASON_LENGTH_MESSAGE = `The reason must be at most ${REASON_MAX_LENGTH} characters.`
export const CHECK_TOTAL_FIELD = 'counted_check_total'

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const BLANK_CHECK_AMOUNT = '0.00'

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function readCheckCents(countedCheckText) {
  if (toTrimmedText(countedCheckText) === '') return 0
  return toCents(countedCheckText)
}

export function createCloseoutForm(closeout) {
  const checkCents = toCents(closeout?.counted_check_total) ?? 0
  return {
    counts: createDenominationCounts(closeout?.denominations),
    countedCheckText: checkCents === 0 ? '' : formatCentsAsAmount(checkCents),
    remark: typeof closeout?.remark === 'string' ? closeout.remark : '',
  }
}

function normalizeQuantity(quantityText) {
  return toQuantity(quantityText) ?? String(quantityText)
}

function isCountsChanged(closeoutForm, savedForm) {
  return DENOMINATIONS.some(
    (denomination) =>
      normalizeQuantity(closeoutForm.counts?.[denomination.code]) !== normalizeQuantity(savedForm.counts[denomination.code]),
  )
}

function normalizeCheckTotal(countedCheckText) {
  return readCheckCents(countedCheckText) ?? String(countedCheckText)
}

export function isCloseoutFormChanged(closeoutForm, closeout) {
  const savedForm = createCloseoutForm(closeout)
  if (isCountsChanged(closeoutForm, savedForm)) return true
  return normalizeCheckTotal(closeoutForm.countedCheckText) !== normalizeCheckTotal(savedForm.countedCheckText)
}

export function computeCountedCents(closeoutForm) {
  return computeCountedCashCents(closeoutForm?.counts) + (readCheckCents(closeoutForm?.countedCheckText) ?? 0)
}

export function computeLiveOverShortCents(closeoutForm, closeout) {
  const serverCents = toSignedCents(closeout?.over_short)
  if (serverCents !== null && !isCloseoutFormChanged(closeoutForm, closeout)) return serverCents
  return computeCountedCents(closeoutForm) - readExpectedDrawerCents(closeout)
}

export function findCloseoutFormErrors(closeoutForm) {
  const closeoutErrors = findDenominationErrors(closeoutForm?.counts)
  if (readCheckCents(closeoutForm?.countedCheckText) === null) {
    closeoutErrors[CHECK_TOTAL_FIELD] = [CHECK_TOTAL_INVALID_MESSAGE]
  }
  return closeoutErrors
}

export function findRemarkError(remarkText, overShortCents) {
  const trimmedRemark = toTrimmedText(remarkText)
  if (trimmedRemark.length > REMARK_MAX_LENGTH) return REMARK_LENGTH_MESSAGE
  if (overShortCents !== 0 && trimmedRemark === '') return REMARK_REQUIRED_MESSAGE
  return ''
}

export function buildCloseoutCountsPayload(closeoutForm, businessDate) {
  const checkCents = readCheckCents(closeoutForm?.countedCheckText) ?? 0
  return {
    business_date: businessDate,
    denominations: buildDenominationPayload(closeoutForm?.counts),
    [CHECK_TOTAL_FIELD]: formatCentsAsAmount(checkCents) || BLANK_CHECK_AMOUNT,
  }
}

export function buildCloseoutSubmitPayload(closeoutForm, businessDate) {
  const trimmedRemark = toTrimmedText(closeoutForm?.remark)
  const submitPayload = { business_date: businessDate }
  if (trimmedRemark !== '') submitPayload.remark = trimmedRemark
  return submitPayload
}

function isRealDate(dateText) {
  const [, yearText, monthText, dayText] = ISO_DATE_PATTERN.exec(dateText)
  const checkDate = new Date(Date.UTC(Number(yearText), Number(monthText) - 1, Number(dayText)))
  return checkDate.getUTCMonth() === Number(monthText) - 1 && checkDate.getUTCDate() === Number(dayText)
}

export function findBusinessDateError(dateText, todayIso) {
  if (typeof dateText !== 'string' || !ISO_DATE_PATTERN.test(dateText)) return DATE_INVALID_MESSAGE
  if (!isRealDate(dateText)) return DATE_INVALID_MESSAGE
  return dateText > todayIso ? DATE_PAST_MESSAGE : ''
}

export function findReopenReasonError(reasonText) {
  const trimmedReason = toTrimmedText(reasonText)
  if (trimmedReason === '') return REOPEN_REASON_REQUIRED_MESSAGE
  return trimmedReason.length > REASON_MAX_LENGTH ? REOPEN_REASON_LENGTH_MESSAGE : ''
}
