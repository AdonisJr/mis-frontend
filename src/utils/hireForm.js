import { EMPLOYMENT_TYPE_OPTIONS, PAY_BASIS_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { CHOOSE_MESSAGE, REQUIRED_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { AMOUNT_MAX_CENTS, formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { RATE_INVALID_MESSAGE } from '@/utils/rateChangeForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DATE_MESSAGE = 'Enter a valid date.'

export const HIRE_FIELD_KEYS = Object.freeze([
  'hire_date',
  'position_id',
  'department_id',
  'employment_type',
  'pay_basis',
  'rate',
  'onboarding_template_id',
])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function hasOption(options, optionValue) {
  return options.some((option) => option.value === optionValue)
}

function isRealDate(dateText) {
  const dateParts = DATE_PATTERN.exec(dateText)
  if (dateParts === null) return false
  const [yearNumber, monthNumber, dayNumber] = dateParts.slice(1).map(Number)
  const parsedDate = new Date(Date.UTC(yearNumber, monthNumber - 1, dayNumber))
  return parsedDate.getUTCMonth() === monthNumber - 1 && parsedDate.getUTCDate() === dayNumber
}

export function createHireForm(opening, todayIso) {
  return {
    hire_date: todayIso,
    position_id: toIdText(opening?.position?.id),
    department_id: toIdText(opening?.department?.id),
    employment_type: opening?.employment_type ?? '',
    pay_basis: '',
    rate: '',
    onboarding_template_id: '',
  }
}

export function pickDefaultTemplateId(templates) {
  if (!Array.isArray(templates)) return ''
  const defaultTemplate = templates.find((template) => template.is_default === true)
  return defaultTemplate ? toIdText(defaultTemplate.id) : ''
}

function findRateError(hireForm) {
  const rateCents = toCents(toText(hireForm.rate))
  const isValidRate = rateCents !== null && rateCents > 0 && rateCents <= AMOUNT_MAX_CENTS
  return isValidRate ? {} : { rate: [RATE_INVALID_MESSAGE] }
}

export function findHireErrors(hireForm) {
  const hireErrors = findRateError(hireForm)
  const hireDate = toText(hireForm.hire_date)
  if (hireDate === '') hireErrors.hire_date = [REQUIRED_MESSAGE]
  else if (!isRealDate(hireDate)) hireErrors.hire_date = [DATE_MESSAGE]
  if (toRecordId(hireForm.position_id) === null) hireErrors.position_id = [CHOOSE_MESSAGE]
  if (!hasOption(EMPLOYMENT_TYPE_OPTIONS, hireForm.employment_type)) hireErrors.employment_type = [CHOOSE_MESSAGE]
  if (!hasOption(PAY_BASIS_OPTIONS, hireForm.pay_basis)) hireErrors.pay_basis = [CHOOSE_MESSAGE]
  return hireErrors
}

// the key is always sent: null means "no checklist", an absent key would make be use the default template
export function buildHirePayload(hireForm) {
  return {
    hire_date: toText(hireForm.hire_date),
    position_id: toRecordId(hireForm.position_id),
    department_id: toRecordId(hireForm.department_id),
    employment_type: hireForm.employment_type,
    pay_basis: hireForm.pay_basis,
    rate: formatCentsAsAmount(toCents(toText(hireForm.rate))),
    onboarding_template_id: toRecordId(hireForm.onboarding_template_id),
  }
}
