import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { VOUCHER_METHOD_BANK_TRANSFER, VOUCHER_METHOD_CHECK } from '@/utils/disbursementVoucherDisplay.js'

// mirrors ReleaseDisbursementVoucherRequest (check_number max:30, bank_reference max:50)
export const CHECK_NUMBER_MAX_LENGTH = 30
export const BANK_REFERENCE_MAX_LENGTH = 50

const DATE_INVALID_MESSAGE = 'Enter a valid date.'
const DATE_FUTURE_MESSAGE = 'The release date cannot be in the future.'
const CHECK_NUMBER_REQUIRED_MESSAGE = 'Enter the check number.'
const CHECK_NUMBER_LENGTH_MESSAGE = `The check number must be at most ${CHECK_NUMBER_MAX_LENGTH} characters.`
const CHECK_DATE_REQUIRED_MESSAGE = 'Enter the check date.'
const BANK_REFERENCE_REQUIRED_MESSAGE = 'Enter the bank reference.'
const BANK_REFERENCE_LENGTH_MESSAGE = `Must be at most ${BANK_REFERENCE_MAX_LENGTH} characters.`

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createReleaseForm(todayIso) {
  return { releaseDate: todayIso, checkNumber: '', checkDate: '', bankReference: '' }
}

export function buildReleaseRule(voucher, todayIso) {
  return { paymentMethod: voucher?.payment_method, todayIso }
}

function findReleaseDateError(releaseDateText, todayIso) {
  if (!isRealIsoDate(releaseDateText)) return DATE_INVALID_MESSAGE
  return releaseDateText > todayIso ? DATE_FUTURE_MESSAGE : ''
}

function findCheckNumberError(checkNumberText) {
  if (checkNumberText === '') return CHECK_NUMBER_REQUIRED_MESSAGE
  return checkNumberText.length > CHECK_NUMBER_MAX_LENGTH ? CHECK_NUMBER_LENGTH_MESSAGE : ''
}

function findCheckDateError(checkDateText) {
  if (checkDateText === '') return CHECK_DATE_REQUIRED_MESSAGE
  return isRealIsoDate(checkDateText) ? '' : DATE_INVALID_MESSAGE
}

function findBankReferenceError(bankReferenceText) {
  if (bankReferenceText === '') return BANK_REFERENCE_REQUIRED_MESSAGE
  return bankReferenceText.length > BANK_REFERENCE_MAX_LENGTH ? BANK_REFERENCE_LENGTH_MESSAGE : ''
}

function collectReleaseMessages(releaseForm, releaseRule) {
  const releaseMessages = {
    release_date: findReleaseDateError(toTrimmedText(releaseForm?.releaseDate), releaseRule?.todayIso),
  }
  if (releaseRule?.paymentMethod === VOUCHER_METHOD_CHECK) {
    releaseMessages.check_number = findCheckNumberError(toTrimmedText(releaseForm?.checkNumber))
    releaseMessages.check_date = findCheckDateError(toTrimmedText(releaseForm?.checkDate))
  }
  if (releaseRule?.paymentMethod === VOUCHER_METHOD_BANK_TRANSFER) {
    releaseMessages.bank_reference = findBankReferenceError(toTrimmedText(releaseForm?.bankReference))
  }
  return releaseMessages
}

export function findReleaseFormErrors(releaseForm, releaseRule) {
  const releaseErrors = {}
  for (const [fieldKey, message] of Object.entries(collectReleaseMessages(releaseForm, releaseRule))) {
    if (message !== '') releaseErrors[fieldKey] = [message]
  }
  return releaseErrors
}

export function buildReleasePayload(releaseForm, paymentMethod) {
  const releasePayload = { release_date: toTrimmedText(releaseForm?.releaseDate) }
  if (paymentMethod === VOUCHER_METHOD_CHECK) {
    releasePayload.check_number = toTrimmedText(releaseForm?.checkNumber)
    releasePayload.check_date = toTrimmedText(releaseForm?.checkDate)
  }
  if (paymentMethod === VOUCHER_METHOD_BANK_TRANSFER) {
    releasePayload.bank_reference = toTrimmedText(releaseForm?.bankReference)
  }
  return releasePayload
}
