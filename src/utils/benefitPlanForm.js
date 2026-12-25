import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'

export const BENEFIT_PLAN_FIELD_KEYS = Object.freeze([
  'type',
  'provider',
  'name',
  'coverage_period',
  'eligible_employment_types',
  'eligible_employment_types.*',
  'min_service_months',
  'rate.*',
])
export const RATE_FIELD_KEYS = Object.freeze([
  'effective_from',
  'member_premium',
  'dependent_premium',
  'employer_share_percent',
  'employee_share_percent',
])
export const SHARE_TOTAL_MESSAGE = 'The employer and employee shares must total 100%.'
export const PREMIUM_MAX_CENTS = 99999999
export const PERCENT_MAX_CENTS = 10000
export const SERVICE_MONTHS_MAX = 120

const TEXT_MAX_LENGTH = 150
const COVERAGE_MAX_LENGTH = 100
const WHOLE_NUMBER_PATTERN = /^\d+$/
const DEFAULT_TYPE = 'hmo'
const DEFAULT_EMPLOYMENT_TYPE = 'regular'
const DEFAULT_SERVICE_MONTHS = '0'
const NESTED_RATE_PREFIX = 'rate.'
const PREMIUM_KEYS = Object.freeze(['member_premium', 'dependent_premium'])
const PERCENT_KEYS = Object.freeze(['employer_share_percent', 'employee_share_percent'])

const PROVIDER_MESSAGE = 'Enter a provider of at most 150 characters.'
const NAME_MESSAGE = 'Enter a name of at most 150 characters.'
const COVERAGE_MESSAGE = 'Coverage period must be at most 100 characters.'
const EMPLOYMENT_TYPES_MESSAGE = 'Choose at least one employment type.'
const SERVICE_MESSAGE = 'Enter whole months from 0 to 120.'
const DATE_MESSAGE = 'Enter a valid date.'
const PREMIUM_MESSAGE = 'Enter an amount from 0 to 999999.99 with at most 2 decimals.'
const PERCENT_MESSAGE = 'Enter a percent from 0 to 100 with at most 2 decimals.'

export function createRateForm(todayIso) {
  return {
    effective_from: todayIso,
    member_premium: '',
    dependent_premium: '',
    employer_share_percent: '',
    employee_share_percent: '',
  }
}

export function createBenefitPlanForm(todayIso) {
  return {
    type: DEFAULT_TYPE,
    provider: '',
    name: '',
    coverage_period: '',
    eligible_employment_types: [DEFAULT_EMPLOYMENT_TYPE],
    min_service_months: DEFAULT_SERVICE_MONTHS,
    rate: createRateForm(todayIso),
  }
}

export function buildFormFromBenefitPlan(plan) {
  return {
    type: plan.type,
    provider: plan.provider,
    name: plan.name,
    coverage_period: plan.coverage_period ?? '',
    eligible_employment_types: [...plan.eligible_employment_types],
    min_service_months: String(plan.min_service_months),
    rate: createRateForm(''),
  }
}

export function toggleEmploymentType(planForm, employmentType) {
  const selectedTypes = planForm.eligible_employment_types
  const nextTypes = selectedTypes.includes(employmentType)
    ? selectedTypes.filter((selectedType) => selectedType !== employmentType)
    : [...selectedTypes, employmentType]
  return { ...planForm, eligible_employment_types: nextTypes }
}

function isWithinCents(amountText, maxCents) {
  const cents = toCents(amountText)
  return cents !== null && cents <= maxCents
}

function findShareTotalError(rateForm) {
  const isEachValid = PERCENT_KEYS.every((percentKey) => isWithinCents(rateForm[percentKey], PERCENT_MAX_CENTS))
  if (!isEachValid) return false
  return toCents(rateForm.employer_share_percent) + toCents(rateForm.employee_share_percent) !== PERCENT_MAX_CENTS
}

export function findRateErrors(rateForm, keyPrefix) {
  const rateErrors = {}
  if (!isRealIsoDate(rateForm.effective_from)) rateErrors[`${keyPrefix}effective_from`] = [DATE_MESSAGE]
  for (const premiumKey of PREMIUM_KEYS) {
    if (!isWithinCents(rateForm[premiumKey], PREMIUM_MAX_CENTS)) rateErrors[keyPrefix + premiumKey] = [PREMIUM_MESSAGE]
  }
  for (const percentKey of PERCENT_KEYS) {
    if (!isWithinCents(rateForm[percentKey], PERCENT_MAX_CENTS)) rateErrors[keyPrefix + percentKey] = [PERCENT_MESSAGE]
  }
  if (findShareTotalError(rateForm)) rateErrors[`${keyPrefix}employee_share_percent`] = [SHARE_TOTAL_MESSAGE]
  return rateErrors
}

function isFilledWithin(fieldText, maxLength) {
  const trimmedText = fieldText.trim()
  return trimmedText !== '' && trimmedText.length <= maxLength
}

function isServiceMonthsValid(monthsText) {
  const trimmedText = String(monthsText).trim()
  return WHOLE_NUMBER_PATTERN.test(trimmedText) && Number(trimmedText) <= SERVICE_MONTHS_MAX
}

function findPlanFieldErrors(planForm) {
  const planErrors = {}
  if (!isFilledWithin(planForm.provider, TEXT_MAX_LENGTH)) planErrors.provider = [PROVIDER_MESSAGE]
  if (!isFilledWithin(planForm.name, TEXT_MAX_LENGTH)) planErrors.name = [NAME_MESSAGE]
  if (planForm.coverage_period.trim().length > COVERAGE_MAX_LENGTH) planErrors.coverage_period = [COVERAGE_MESSAGE]
  if (planForm.eligible_employment_types.length === 0) planErrors.eligible_employment_types = [EMPLOYMENT_TYPES_MESSAGE]
  if (!isServiceMonthsValid(planForm.min_service_months)) planErrors.min_service_months = [SERVICE_MESSAGE]
  return planErrors
}

export function findBenefitPlanErrors(planForm, isCreate) {
  const planErrors = findPlanFieldErrors(planForm)
  if (!isCreate) return planErrors
  return { ...planErrors, ...findRateErrors(planForm.rate, NESTED_RATE_PREFIX) }
}

export function buildBenefitPlanPayload(planForm) {
  return {
    type: planForm.type,
    provider: planForm.provider.trim(),
    name: planForm.name.trim(),
    coverage_period: planForm.coverage_period.trim() || null,
    eligible_employment_types: [...planForm.eligible_employment_types],
    min_service_months: Number(planForm.min_service_months),
  }
}

export function buildRatePayload(rateForm) {
  const ratePayload = { effective_from: rateForm.effective_from }
  for (const amountKey of [...PREMIUM_KEYS, ...PERCENT_KEYS]) {
    ratePayload[amountKey] = formatCentsAsAmount(toCents(rateForm[amountKey]))
  }
  return ratePayload
}

export function buildCreatePlanPayload(planForm) {
  return { ...buildBenefitPlanPayload(planForm), rate: buildRatePayload(planForm.rate) }
}

// be keys an array error as the field or as field.<index>
export function findGroupError(fieldErrors, fieldKey) {
  const errorKey = Object.keys(fieldErrors).find((key) => key === fieldKey || key.startsWith(`${fieldKey}.`))
  return errorKey === undefined ? '' : (fieldErrors[errorKey]?.[0] ?? '')
}
