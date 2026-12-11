import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { AMOUNT_MAX_CENTS, formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { findRequirementFileError } from '@/utils/studentRequirementForm.js'

export const CONTRACT_REMARKS_MAX_LENGTH = 1000
export const CONTRACT_TYPE_REQUIRED_MESSAGE = 'Choose a contract type.'
export const START_DATE_REQUIRED_MESSAGE = 'The start date is required.'
export const END_DATE_ORDER_MESSAGE = 'The end date cannot be before the start date.'
export const RATE_AT_SIGNING_MESSAGE = 'Enter a rate above 0 with at most 2 decimals.'
export const REMARKS_TOO_LONG_MESSAGE = `Remarks must be ${CONTRACT_REMARKS_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toTextOrNull(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

export function createEmploymentContractForm() {
  return {
    contract_type: '',
    start_date: '',
    end_date: '',
    position_id: '',
    rate_at_signing: '',
    remarks: '',
    file: null,
  }
}

function findDateErrors(contractForm) {
  const startDate = toText(contractForm?.start_date)
  const endDate = toText(contractForm?.end_date)
  if (startDate === '') return { start_date: [START_DATE_REQUIRED_MESSAGE] }
  if (endDate !== '' && endDate < startDate) return { end_date: [END_DATE_ORDER_MESSAGE] }
  return {}
}

function findRateErrors(contractForm) {
  const rateCents = toCents(toText(contractForm?.rate_at_signing))
  const isValidRate = rateCents !== null && rateCents > 0 && rateCents <= AMOUNT_MAX_CENTS
  return isValidRate ? {} : { rate_at_signing: [RATE_AT_SIGNING_MESSAGE] }
}

export function findEmploymentContractErrors(contractForm) {
  const contractErrors = { ...findDateErrors(contractForm), ...findRateErrors(contractForm) }
  const fileError = findRequirementFileError(contractForm?.file)
  const isKnownType = EMPLOYMENT_TYPE_OPTIONS.some((option) => option.value === contractForm?.contract_type)
  if (!isKnownType) contractErrors.contract_type = [CONTRACT_TYPE_REQUIRED_MESSAGE]
  if (toText(contractForm?.remarks).length > CONTRACT_REMARKS_MAX_LENGTH) contractErrors.remarks = [REMARKS_TOO_LONG_MESSAGE]
  if (fileError !== '') contractErrors.file = [fileError]
  return contractErrors
}

export function buildEmploymentContractForm(contractForm) {
  return {
    contract_type: contractForm.contract_type,
    start_date: toText(contractForm.start_date),
    end_date: toTextOrNull(contractForm.end_date),
    position_id: toRecordId(contractForm.position_id),
    rate_at_signing: formatCentsAsAmount(toCents(toText(contractForm.rate_at_signing))),
    remarks: toTextOrNull(contractForm.remarks),
    file: contractForm.file,
  }
}
