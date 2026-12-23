import { EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { ACCRUAL_METHOD_OPTIONS } from '@/utils/leaveTypeDisplay.js'
import { toCents } from '@/utils/moneyDisplay.js'
import {
  CODE_FORMAT_MESSAGE,
  CODE_REQUIRED_MESSAGE,
  CODE_TOO_LONG_MESSAGE,
  NAME_REQUIRED_MESSAGE,
  NAME_TOO_LONG_MESSAGE,
} from '@/utils/payItemTypeForm.js'

export const LEAVE_TYPE_CODE_MAX_LENGTH = 20
export const LEAVE_TYPE_NAME_MAX_LENGTH = 100
export const MIN_SERVICE_MONTHS_MAX = 600
export const LEAVE_DAYS_MAX_HUNDREDTHS = 36600
export const EXPIRY_MONTHS_MIN = 1
export const EXPIRY_MONTHS_MAX = 12
export const LEAVE_CODE_PATTERN = /^[A-Z0-9_]+$/

const WHOLE_NUMBER_PATTERN = /^\d+$/
const ACCRUAL_NONE = 'none'

export const DAYS_MESSAGE = 'Enter days above 0 and up to 366, with at most 2 decimals.'
export const SERVICE_MONTHS_MESSAGE = 'Enter whole months from 0 to 600.'
export const EXPIRY_MONTHS_MESSAGE = 'Enter whole months from 1 to 12, or leave blank.'
export const ACCRUAL_METHOD_MESSAGE = 'Choose an accrual method.'
export const UNPAID_RULES_MESSAGE = 'An unpaid leave type cannot accrue or carry over.'
export const PER_REQUEST_RULES_MESSAGE = 'A leave type with a per-request limit cannot accrue or carry over.'
export const USED_KIND_MESSAGE =
  'The paid setting and whether a per-request limit applies cannot change once the leave type is used.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toNullableText(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

export function createEmptyLeaveTypeForm() {
  return {
    code: '',
    name: '',
    is_paid: true,
    is_half_day_allowed: false,
    requires_confirmation: false,
    is_cash_convertible: false,
    eligible_sex: '',
    eligible_employment_types: [],
    min_service_months: '0',
    accrual_method: ACCRUAL_NONE,
    accrual_days: '',
    accrual_cap_days: '',
    is_carry_over_allowed: false,
    carry_over_max_days: '',
    carry_over_expiry_months: '',
    max_days_per_request: '',
  }
}

export function buildFormFromLeaveType(leaveType) {
  if (leaveType === null || typeof leaveType !== 'object') return createEmptyLeaveTypeForm()
  return {
    code: leaveType.code ?? '',
    name: leaveType.name ?? '',
    is_paid: leaveType.is_paid === true,
    is_half_day_allowed: leaveType.is_half_day_allowed === true,
    requires_confirmation: leaveType.requires_confirmation === true,
    is_cash_convertible: leaveType.is_cash_convertible === true,
    eligible_sex: leaveType.eligible_sex ?? '',
    eligible_employment_types: Array.isArray(leaveType.eligible_employment_types) ? [...leaveType.eligible_employment_types] : [],
    min_service_months: toText(leaveType.min_service_months),
    accrual_method: leaveType.accrual_method ?? ACCRUAL_NONE,
    accrual_days: toText(leaveType.accrual_days),
    accrual_cap_days: toText(leaveType.accrual_cap_days),
    is_carry_over_allowed: leaveType.is_carry_over_allowed === true,
    carry_over_max_days: toText(leaveType.carry_over_max_days),
    carry_over_expiry_months: toText(leaveType.carry_over_expiry_months),
    max_days_per_request: toText(leaveType.max_days_per_request),
  }
}

function isValidDays(daysText) {
  const hundredths = toCents(daysText)
  return hundredths !== null && hundredths > 0 && hundredths <= LEAVE_DAYS_MAX_HUNDREDTHS
}

function isValidWholeNumber(numberText, bounds) {
  if (!WHOLE_NUMBER_PATTERN.test(numberText)) return false
  const wholeNumber = Number(numberText)
  return wholeNumber >= bounds.min && wholeNumber <= bounds.max
}

function findCodeErrors(typeForm) {
  const codeText = toText(typeForm?.code).toUpperCase()
  if (codeText === '') return { code: [CODE_REQUIRED_MESSAGE] }
  if (codeText.length > LEAVE_TYPE_CODE_MAX_LENGTH) return { code: [CODE_TOO_LONG_MESSAGE] }
  return LEAVE_CODE_PATTERN.test(codeText) ? {} : { code: [CODE_FORMAT_MESSAGE] }
}

function findNameErrors(typeForm) {
  const nameText = toText(typeForm?.name)
  if (nameText === '') return { name: [NAME_REQUIRED_MESSAGE] }
  return nameText.length > LEAVE_TYPE_NAME_MAX_LENGTH ? { name: [NAME_TOO_LONG_MESSAGE] } : {}
}

function findServiceErrors(typeForm) {
  const isValid = isValidWholeNumber(toText(typeForm?.min_service_months), { min: 0, max: MIN_SERVICE_MONTHS_MAX })
  return isValid ? {} : { min_service_months: [SERVICE_MONTHS_MESSAGE] }
}

function findOptionalDaysErrors(typeForm, fieldKey) {
  const daysText = toText(typeForm?.[fieldKey])
  return daysText === '' || isValidDays(daysText) ? {} : { [fieldKey]: [DAYS_MESSAGE] }
}

function findAccrualErrors(typeForm) {
  const accrualMethod = typeForm?.accrual_method
  if (!ACCRUAL_METHOD_OPTIONS.some((option) => option.value === accrualMethod)) {
    return { accrual_method: [ACCRUAL_METHOD_MESSAGE] }
  }
  if (accrualMethod === ACCRUAL_NONE) return {}
  const accrualDaysText = toText(typeForm.accrual_days)
  const daysErrors = isValidDays(accrualDaysText) ? {} : { accrual_days: [DAYS_MESSAGE] }
  return { ...daysErrors, ...findOptionalDaysErrors(typeForm, 'accrual_cap_days') }
}

function findExpiryErrors(typeForm) {
  const expiryText = toText(typeForm?.carry_over_expiry_months)
  if (expiryText === '') return {}
  const isValid = isValidWholeNumber(expiryText, { min: EXPIRY_MONTHS_MIN, max: EXPIRY_MONTHS_MAX })
  return isValid ? {} : { carry_over_expiry_months: [EXPIRY_MONTHS_MESSAGE] }
}

function findCarryOverErrors(typeForm) {
  if (typeForm?.is_carry_over_allowed !== true) return {}
  return { ...findOptionalDaysErrors(typeForm, 'carry_over_max_days'), ...findExpiryErrors(typeForm) }
}

function hasRuleConflict(typeForm) {
  const isAccruing = typeForm?.accrual_method !== ACCRUAL_NONE
  return isAccruing || typeForm?.is_carry_over_allowed === true
}

function buildRuleConflictErrors(typeForm, conflictMessage) {
  const conflictErrors = {}
  if (typeForm.accrual_method !== ACCRUAL_NONE) conflictErrors.accrual_method = [conflictMessage]
  if (typeForm.is_carry_over_allowed === true) conflictErrors.is_carry_over_allowed = [conflictMessage]
  return conflictErrors
}

function findKindRuleErrors(typeForm) {
  if (!hasRuleConflict(typeForm)) return {}
  if (typeForm.is_paid !== true) return buildRuleConflictErrors(typeForm, UNPAID_RULES_MESSAGE)
  const hasLimit = toText(typeForm.max_days_per_request) !== ''
  return hasLimit ? buildRuleConflictErrors(typeForm, PER_REQUEST_RULES_MESSAGE) : {}
}

function findUsedKindErrors(typeForm, originalType) {
  if (originalType?.is_used !== true) return {}
  const wasPaidChanged = (typeForm?.is_paid === true) !== (originalType.is_paid === true)
  const wasLimitToggled = (toText(typeForm?.max_days_per_request) !== '') !== (toText(originalType.max_days_per_request) !== '')
  return wasPaidChanged || wasLimitToggled ? { max_days_per_request: [USED_KIND_MESSAGE] } : {}
}

export function findLeaveTypeFormErrors(typeForm, originalType) {
  return {
    ...findCodeErrors(typeForm),
    ...findNameErrors(typeForm),
    ...findServiceErrors(typeForm),
    ...findAccrualErrors(typeForm),
    ...findCarryOverErrors(typeForm),
    ...findOptionalDaysErrors(typeForm, 'max_days_per_request'),
    ...findKindRuleErrors(typeForm),
    ...findUsedKindErrors(typeForm, originalType),
  }
}

function listEmploymentTypes(typeForm) {
  const chosenTypes = Array.isArray(typeForm.eligible_employment_types) ? typeForm.eligible_employment_types : []
  const orderedTypes = EMPLOYMENT_TYPE_OPTIONS.map((option) => option.value).filter((typeValue) => chosenTypes.includes(typeValue))
  return orderedTypes.length === 0 ? null : orderedTypes
}

function buildAccrualPayload(typeForm) {
  const isAccruing = typeForm.accrual_method !== ACCRUAL_NONE
  return {
    accrual_method: typeForm.accrual_method,
    accrual_days: isAccruing ? toNullableText(typeForm.accrual_days) : null,
    accrual_cap_days: isAccruing ? toNullableText(typeForm.accrual_cap_days) : null,
  }
}

function buildCarryOverPayload(typeForm) {
  const isCarrying = typeForm.is_carry_over_allowed === true
  const expiryText = toText(typeForm.carry_over_expiry_months)
  return {
    is_carry_over_allowed: isCarrying,
    carry_over_max_days: isCarrying ? toNullableText(typeForm.carry_over_max_days) : null,
    carry_over_expiry_months: isCarrying && expiryText !== '' ? Number(expiryText) : null,
  }
}

export function buildLeaveTypePayload(typeForm) {
  return {
    code: toText(typeForm.code).toUpperCase(),
    name: toText(typeForm.name),
    is_paid: typeForm.is_paid === true,
    is_half_day_allowed: typeForm.is_half_day_allowed === true,
    requires_confirmation: typeForm.requires_confirmation === true,
    is_cash_convertible: typeForm.is_cash_convertible === true,
    eligible_sex: toNullableText(typeForm.eligible_sex),
    eligible_employment_types: listEmploymentTypes(typeForm),
    min_service_months: Number(toText(typeForm.min_service_months)),
    ...buildAccrualPayload(typeForm),
    ...buildCarryOverPayload(typeForm),
    max_days_per_request: toNullableText(typeForm.max_days_per_request),
  }
}
