import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors the semi_monthly, monthly and weekly subset of be WithholdingTaxBracket::FREQUENCIES
export const SEMI_MONTHLY_FREQUENCY = 'semi_monthly'
export const MONTHLY_FREQUENCY = 'monthly'
export const WEEKLY_FREQUENCY = 'weekly'
export const PAY_FREQUENCY_OPTIONS = freezeEntries([
  { value: SEMI_MONTHLY_FREQUENCY, label: 'Semi-monthly' },
  { value: MONTHLY_FREQUENCY, label: 'Monthly' },
  { value: WEEKLY_FREQUENCY, label: 'Weekly' },
])
// ISO weekday numbers, as sent in pay_weekday
export const PAY_WEEKDAY_OPTIONS = freezeEntries([
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' },
  { value: '7', label: 'Sunday' },
])
export const DEFAULT_FIRST_CUTOFF_DAY = 15
export const DEFAULT_PAY_WEEKDAY = 5

export const PAY_SCHEDULE_COLUMNS = freezeEntries([
  { key: 'name', label: 'Name' },
  { key: 'frequency', label: 'Frequency' },
  { key: 'rule', label: 'Cut-off rule' },
  { key: 'is_active', label: 'Status' },
])

export const PAY_PERIOD_COLUMNS = freezeEntries([
  { key: 'period', label: 'Period' },
  { key: 'cutoff', label: 'Cut-off' },
  { key: 'pay_date', label: 'Pay date' },
  { key: 'status', label: 'Status' },
])

const PERIOD_STATUS_OPEN = 'open'
const SEMI_MONTHLY_CUTOFF_LABELS = Object.freeze({ 1: '1st cut-off', 2: '2nd cut-off' })
const MONTHLY_CUTOFF_LABEL = 'Monthly'
const MONTHLY_RULE_TEXT = '1st–last day, paid on the last day'
const RANGE_SEPARATOR = ' – '
const GENERATE_YEAR_SPAN = 1
const ORDINAL_SUFFIXES = Object.freeze({ 1: 'st', 2: 'nd', 3: 'rd' })
const ORDINAL_DEFAULT_SUFFIX = 'th'
const ORDINAL_TEEN_START = 11
const ORDINAL_TEEN_END = 13
const UNITS_DIVISOR = 10
const HUNDREDS_DIVISOR = 100
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const PAY_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

const PERIOD_STATUS_CHIPS = Object.freeze({
  open: Object.freeze({ label: 'Open', colorClass: 'bg-success-soft text-success' }),
  in_payroll: Object.freeze({ label: 'In payroll', colorClass: 'bg-warning-soft text-warning' }),
  paid: Object.freeze({ label: 'Paid', colorClass: NEUTRAL_CHIP_CLASS }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })

function findOptionLabel(options, optionValue) {
  const matchedOption = options.find((option) => option.value === optionValue)
  return matchedOption ? matchedOption.label : NO_VALUE_LABEL
}

export function getFrequencyLabel(frequency) {
  return findOptionLabel(PAY_FREQUENCY_OPTIONS, frequency)
}

export function formatOrdinal(dayNumber) {
  const lastTwoDigits = dayNumber % HUNDREDS_DIVISOR
  const isTeen = lastTwoDigits >= ORDINAL_TEEN_START && lastTwoDigits <= ORDINAL_TEEN_END
  const suffix = isTeen ? ORDINAL_DEFAULT_SUFFIX : (ORDINAL_SUFFIXES[dayNumber % UNITS_DIVISOR] ?? ORDINAL_DEFAULT_SUFFIX)
  return `${dayNumber}${suffix}`
}

function formatSemiMonthlyRule(firstCutoffEndDay) {
  const endDay = Number(firstCutoffEndDay)
  if (!Number.isInteger(endDay)) return NO_VALUE_LABEL
  return `1–${endDay} paid on the ${formatOrdinal(endDay)} · ${endDay + 1}–end paid on the last day`
}

function formatWeeklyRule(payWeekday) {
  const weekdayLabel = findOptionLabel(PAY_WEEKDAY_OPTIONS, String(payWeekday))
  if (weekdayLabel === NO_VALUE_LABEL) return NO_VALUE_LABEL
  return `7 days ending ${weekdayLabel}, paid ${weekdayLabel}`
}

export function formatScheduleRule(schedule) {
  if (schedule?.frequency === SEMI_MONTHLY_FREQUENCY) return formatSemiMonthlyRule(schedule.first_cutoff_end_day)
  if (schedule?.frequency === MONTHLY_FREQUENCY) return MONTHLY_RULE_TEXT
  if (schedule?.frequency === WEEKLY_FREQUENCY) return formatWeeklyRule(schedule.pay_weekday)
  return NO_VALUE_LABEL
}

export function formatCutoffLabel(period, frequency) {
  if (frequency === SEMI_MONTHLY_FREQUENCY) return SEMI_MONTHLY_CUTOFF_LABELS[period?.cutoff_index] ?? NO_VALUE_LABEL
  if (frequency === MONTHLY_FREQUENCY) return MONTHLY_CUTOFF_LABEL
  if (frequency === WEEKLY_FREQUENCY && Number.isInteger(period?.cutoff_index)) return `Week ${period.cutoff_index}`
  return NO_VALUE_LABEL
}

export function formatPayDate(isoDate) {
  const dateParts = typeof isoDate === 'string' ? ISO_DATE_PATTERN.exec(isoDate) : null
  if (dateParts === null) return NO_VALUE_LABEL
  const timestamp = Date.UTC(Number(dateParts[1]), Number(dateParts[2]) - 1, Number(dateParts[3]))
  const isRealDate = new Date(timestamp).toISOString().startsWith(isoDate)
  return isRealDate ? PAY_DATE_FORMAT.format(timestamp) : NO_VALUE_LABEL
}

export function formatPeriodRange(period) {
  return formatDisplayDate(period?.start_date) + RANGE_SEPARATOR + formatDisplayDate(period?.end_date)
}

export function getPeriodStatusChip(status) {
  return PERIOD_STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

export function buildPayPeriodRows(periods, frequency) {
  if (!Array.isArray(periods)) return []
  return periods.map((period) => ({
    key: `period-${period.id}`,
    id: period.id,
    periodText: formatPeriodRange(period),
    cutoffText: formatCutoffLabel(period, frequency),
    payDateText: formatPayDate(period.pay_date),
    statusChip: getPeriodStatusChip(period.status),
    canDelete: period.status === PERIOD_STATUS_OPEN,
  }))
}

export function listGenerateYearOptions(currentYear) {
  const baseYear = Number(currentYear)
  return [baseYear - GENERATE_YEAR_SPAN, baseYear, baseYear + GENERATE_YEAR_SPAN].map(String)
}

function pluralizePeriods(periodCount) {
  return periodCount === 1 ? 'period' : 'periods'
}

export function buildGenerateResultMessage(generateResponse) {
  const createdCount = Number(generateResponse?.created_count ?? 0)
  const skippedCount = Number(generateResponse?.skipped_count ?? 0)
  return `${createdCount} ${pluralizePeriods(createdCount)} generated, ${skippedCount} already existed.`
}

export function buildPeriodDeleteMessage(period) {
  return `Delete the open period ${formatPeriodRange(period)}? It can be generated again later.`
}

export function findCurrentAssignment(assignmentResponse) {
  const currentAssignment = assignmentResponse?.current_assignment
  return currentAssignment !== null && typeof currentAssignment === 'object' ? currentAssignment : null
}

function isLaterAssignment(candidate, best) {
  if (best === null) return true
  if (candidate.effective_from !== best.effective_from) return candidate.effective_from > best.effective_from
  return (candidate.id ?? 0) > (best.id ?? 0)
}

// mirrors be D7: the latest effective_from on or before the date, the latest id on a tie
export function findAssignmentOn(assignments, isoDate) {
  if (!Array.isArray(assignments)) return null
  let latestAssignment = null
  for (const assignment of assignments) {
    const isInEffect = typeof assignment?.effective_from === 'string' && assignment.effective_from <= isoDate
    if (isInEffect && isLaterAssignment(assignment, latestAssignment)) latestAssignment = assignment
  }
  return latestAssignment
}

export function isPayScheduleRuleLocked(schedule) {
  return schedule?.has_periods === true
}
