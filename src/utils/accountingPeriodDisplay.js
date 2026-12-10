import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const MONTH_NAMES = Object.freeze([
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
])

export const PERIOD_STATUS_OPEN = 'open'
export const PERIOD_STATUS_CLOSED = 'closed'

export const PERIOD_STATUS_CHIPS = Object.freeze({
  [PERIOD_STATUS_OPEN]: Object.freeze({ label: 'Open', colorClass: 'bg-neutral-soft text-neutral' }),
  [PERIOD_STATUS_CLOSED]: Object.freeze({ label: 'Closed', colorClass: 'bg-success-soft text-success' }),
})

// mirrors AccountingPeriod::MIN_YEAR and MAX_YEAR (both inclusive)
export const ACCOUNTING_YEAR_MIN = 2000
export const ACCOUNTING_YEAR_MAX = 2099
export const YEAR_INVALID_MESSAGE = 'Enter a year from 2000 to 2099.'

// mirrors PeriodLock::CLOSED_MESSAGE_FORMAT
export const CLOSED_PERIOD_MESSAGE_PATTERN = /^The accounting period [A-Z][a-z]+ \d{4} is closed\.$/

export const PERIOD_COLUMNS = Object.freeze(
  [
    { key: 'label', label: 'Month' },
    { key: 'status', label: 'Status' },
    { key: 'closed_by', label: 'Closed by' },
    { key: 'closed_at', label: 'Closed on' },
    { key: 'entry_count', label: 'Entries' },
  ].map((column) => Object.freeze(column)),
)

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-\d{2}$/
const YEAR_TEXT_PATTERN = /^\d{4}$/
const FIRST_MONTH = 1

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function isClosedPeriodMessage(messageText) {
  return typeof messageText === 'string' && CLOSED_PERIOD_MESSAGE_PATTERN.test(messageText)
}

export function formatPeriodLabelFromDate(isoDate) {
  const dateParts = typeof isoDate === 'string' ? ISO_DATE_PATTERN.exec(isoDate) : null
  if (dateParts === null) return ''
  const monthNumber = Number(dateParts[2])
  if (monthNumber < FIRST_MONTH || monthNumber > MONTH_NAMES.length) return ''
  return `${MONTH_NAMES[monthNumber - 1]} ${dateParts[1]}`
}

export function getPeriodStatusChip(status) {
  if (typeof status !== 'string') return null
  return Object.hasOwn(PERIOD_STATUS_CHIPS, status) ? PERIOD_STATUS_CHIPS[status] : null
}

function buildReopenNote(period) {
  if (!isRecordObject(period.reopened_by)) return ''
  const reopenedOn = formatTimestampDate(period.reopened_at)
  return `Reopened by ${period.reopened_by.name} on ${reopenedOn}: ${period.reopen_reason ?? NO_VALUE_LABEL}`
}

function buildPeriodRow(period) {
  return {
    key: `period-${period.year}-${period.month}`,
    year: period.year,
    month: period.month,
    label: period.label,
    statusChip: getPeriodStatusChip(period.status),
    closedByText: period.closed_by?.name ?? NO_VALUE_LABEL,
    closedAtText: formatTimestampDate(period.closed_at),
    entryCountText: String(period.entry_count),
    reopenNote: buildReopenNote(period),
    canClose: period.can_close === true,
    canReopen: period.can_reopen === true,
  }
}

export function buildPeriodRows(accountingYear) {
  if (!isRecordObject(accountingYear) || !Array.isArray(accountingYear.periods)) return []
  return accountingYear.periods.map(buildPeriodRow)
}

export function parseYearText(yearText) {
  if (typeof yearText !== 'string' || !YEAR_TEXT_PATTERN.test(yearText)) return null
  const yearNumber = Number(yearText)
  return yearNumber >= ACCOUNTING_YEAR_MIN && yearNumber <= ACCOUNTING_YEAR_MAX ? yearNumber : null
}

export function findYearError(yearText) {
  return parseYearText(yearText) === null ? YEAR_INVALID_MESSAGE : ''
}

export function readYearQuery(routeQuery) {
  return parseYearText(String(routeQuery?.year ?? ''))
}

export function buildAccountingYearParams(year) {
  return year === null ? {} : { year }
}

export function buildYearQuery(year) {
  return { year: String(year) }
}
