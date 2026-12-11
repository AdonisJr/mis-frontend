import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { EMPLOYEE_STATUS_OPTIONS } from '@/utils/employeeSearch.js'
import {
  DEFAULT_FIRST_CUTOFF_DAY,
  DEFAULT_PAY_WEEKDAY,
  PAY_FREQUENCY_OPTIONS,
  PAY_WEEKDAY_OPTIONS,
  SEMI_MONTHLY_FREQUENCY,
  WEEKLY_FREQUENCY,
} from '@/utils/payPeriodDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'

export const PAY_SCHEDULE_NAME_MAX_LENGTH = 100
export const FIRST_CUTOFF_DAY_MIN = 1
export const FIRST_CUTOFF_DAY_MAX = 27
export const GENERATE_YEAR_MIN = 2000
export const GENERATE_YEAR_MAX = 2100

export const NAME_REQUIRED_MESSAGE = 'Name is required.'
export const NAME_TOO_LONG_MESSAGE = `Name must be ${PAY_SCHEDULE_NAME_MAX_LENGTH} characters or fewer.`
export const FREQUENCY_INVALID_MESSAGE = 'Choose a frequency.'
export const CUTOFF_DAY_MESSAGE = `Enter a whole day from ${FIRST_CUTOFF_DAY_MIN} to ${FIRST_CUTOFF_DAY_MAX}.`
export const WEEKDAY_MESSAGE = 'Choose a pay weekday.'
export const YEAR_MESSAGE = `Enter a year from ${GENERATE_YEAR_MIN} to ${GENERATE_YEAR_MAX}.`
export const SCHEDULE_REQUIRED_MESSAGE = 'Choose a pay schedule.'
export const EFFECTIVE_DATE_INVALID_MESSAGE = 'Enter a valid effective date.'
export const EFFECTIVE_DATE_ORDER_MESSAGE = 'The effective date must be after the latest schedule change.'

const WHOLE_NUMBER_PATTERN = /^\d+$/

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toWholeNumber(fieldValue) {
  const numberText = toText(fieldValue)
  return WHOLE_NUMBER_PATTERN.test(numberText) ? Number(numberText) : null
}

function isKnownFrequency(frequency) {
  return PAY_FREQUENCY_OPTIONS.some((option) => option.value === frequency)
}

function toRuleText(ruleValue, defaultValue) {
  return ruleValue === null || ruleValue === undefined ? String(defaultValue) : String(ruleValue)
}

export function createEmptyPayScheduleForm() {
  return {
    name: '',
    frequency: SEMI_MONTHLY_FREQUENCY,
    first_cutoff_end_day: String(DEFAULT_FIRST_CUTOFF_DAY),
    pay_weekday: String(DEFAULT_PAY_WEEKDAY),
  }
}

export function buildFormFromPaySchedule(schedule) {
  if (schedule === null || typeof schedule !== 'object') return createEmptyPayScheduleForm()
  return {
    name: schedule.name ?? '',
    frequency: schedule.frequency ?? SEMI_MONTHLY_FREQUENCY,
    first_cutoff_end_day: toRuleText(schedule.first_cutoff_end_day, DEFAULT_FIRST_CUTOFF_DAY),
    pay_weekday: toRuleText(schedule.pay_weekday, DEFAULT_PAY_WEEKDAY),
  }
}

function findNameErrors(scheduleForm) {
  const nameText = toText(scheduleForm?.name)
  if (nameText === '') return { name: [NAME_REQUIRED_MESSAGE] }
  if (nameText.length > PAY_SCHEDULE_NAME_MAX_LENGTH) return { name: [NAME_TOO_LONG_MESSAGE] }
  return {}
}

function findRuleErrors(scheduleForm) {
  const frequency = scheduleForm?.frequency
  if (!isKnownFrequency(frequency)) return { frequency: [FREQUENCY_INVALID_MESSAGE] }
  if (frequency === SEMI_MONTHLY_FREQUENCY) {
    const cutoffDay = toWholeNumber(scheduleForm.first_cutoff_end_day)
    const isValidDay = cutoffDay !== null && cutoffDay >= FIRST_CUTOFF_DAY_MIN && cutoffDay <= FIRST_CUTOFF_DAY_MAX
    return isValidDay ? {} : { first_cutoff_end_day: [CUTOFF_DAY_MESSAGE] }
  }
  if (frequency !== WEEKLY_FREQUENCY) return {}
  const isKnownWeekday = PAY_WEEKDAY_OPTIONS.some((option) => option.value === toText(scheduleForm.pay_weekday))
  return isKnownWeekday ? {} : { pay_weekday: [WEEKDAY_MESSAGE] }
}

export function findPayScheduleFormErrors(scheduleForm) {
  return { ...findNameErrors(scheduleForm), ...findRuleErrors(scheduleForm) }
}

export function buildPaySchedulePayload(scheduleForm) {
  const isSemiMonthly = scheduleForm.frequency === SEMI_MONTHLY_FREQUENCY
  const isWeekly = scheduleForm.frequency === WEEKLY_FREQUENCY
  return {
    name: toText(scheduleForm.name),
    frequency: scheduleForm.frequency,
    first_cutoff_end_day: isSemiMonthly ? toWholeNumber(scheduleForm.first_cutoff_end_day) : null,
    pay_weekday: isWeekly ? toWholeNumber(scheduleForm.pay_weekday) : null,
  }
}

export function createGenerateForm(currentYear) {
  return { year: String(currentYear) }
}

export function findGenerateErrors(generateForm) {
  const year = toWholeNumber(generateForm?.year)
  const isValidYear = year !== null && year >= GENERATE_YEAR_MIN && year <= GENERATE_YEAR_MAX
  return isValidYear ? {} : { year: [YEAR_MESSAGE] }
}

export function buildGeneratePayload(generateForm) {
  return { year: toWholeNumber(generateForm.year) }
}

export function createAssignmentForm(todayIso) {
  return { pay_schedule_id: '', effective_from: todayIso }
}

function findAssignmentDateErrors(assignmentForm, latestEffectiveFrom) {
  const effectiveFrom = toText(assignmentForm?.effective_from)
  if (!isRealIsoDate(effectiveFrom)) return { effective_from: [EFFECTIVE_DATE_INVALID_MESSAGE] }
  const isAfterLatest = !latestEffectiveFrom || effectiveFrom > latestEffectiveFrom
  return isAfterLatest ? {} : { effective_from: [EFFECTIVE_DATE_ORDER_MESSAGE] }
}

export function findAssignmentErrors(assignmentForm, latestEffectiveFrom) {
  const scheduleErrors = toRecordId(assignmentForm?.pay_schedule_id) === null ? { pay_schedule_id: [SCHEDULE_REQUIRED_MESSAGE] } : {}
  return { ...scheduleErrors, ...findAssignmentDateErrors(assignmentForm, latestEffectiveFrom) }
}

export function buildAssignmentPayload(assignmentForm) {
  return {
    pay_schedule_id: toRecordId(assignmentForm.pay_schedule_id),
    effective_from: toText(assignmentForm.effective_from),
  }
}

// the schedule list is unpaginated (be D22), so unlike the catalog filters there is no page param
export function buildPayScheduleListParams(scheduleFilters) {
  const listParams = {}
  const normalizedSearch = normalizeSearchText(scheduleFilters?.search)
  const isKnownStatus = EMPLOYEE_STATUS_OPTIONS.some((option) => option.value === scheduleFilters?.status)
  if (normalizedSearch !== '') listParams.search = normalizedSearch
  if (isKnownStatus) listParams.status = scheduleFilters.status
  return listParams
}
