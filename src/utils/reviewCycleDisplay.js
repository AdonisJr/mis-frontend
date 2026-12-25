import { REVIEW_CYCLE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const DATE_RANGE_SEPARATOR = ' – '
const NO_DEPARTMENT_LABEL = 'No department'
const STATUS_OPEN = 'open'
const ACTION_OPEN = 'open'
const ACTION_CLOSE = 'close'
const ACTION_DELETE = 'delete'

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

// mirrors be ReviewCycle::STATUSES
export const CYCLE_STATUS_OPTIONS = freezeOptions([
  { value: 'draft', label: 'Draft' },
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
])

export const REVIEW_CYCLE_COLUMNS = freezeOptions([
  { key: 'name', label: 'Cycle' },
  { key: 'school_year', label: 'School year' },
  { key: 'period', label: 'Period' },
  { key: 'dates', label: 'Dates' },
  { key: 'progress', label: 'Submitted' },
  { key: 'status', label: 'Status' },
])

export const PROGRESS_COLUMNS = freezeOptions([
  { key: 'department', label: 'Department' },
  { key: 'total', label: 'Reviews' },
  { key: 'not_started', label: 'Not started' },
  { key: 'in_review', label: 'In review' },
  { key: 'submitted', label: 'Submitted' },
  { key: 'acknowledged', label: 'Acknowledged' },
  { key: 'done', label: 'Done' },
])

export function getCycleStatusChip(status) {
  const matchedOption = CYCLE_STATUS_OPTIONS.find((option) => option.value === status)
  if (!matchedOption) return { label: String(status), colorClass: NEUTRAL_CHIP_CLASS }
  const colorClass = status === STATUS_OPEN ? SUCCESS_CHIP_CLASS : NEUTRAL_CHIP_CLASS
  return { label: matchedOption.label, colorClass }
}

function buildProgressText(cycle) {
  return `${cycle.submitted_count ?? 0} / ${cycle.review_count ?? 0}`
}

function buildDateRange(cycle) {
  return `${formatDisplayDate(cycle.start_date)}${DATE_RANGE_SEPARATOR}${formatDisplayDate(cycle.due_date)}`
}

export function buildCycleRows(cycles) {
  if (!Array.isArray(cycles)) return []
  return cycles.map((cycle) => ({
    id: cycle.id,
    name: cycle.name,
    school_year: cycle.school_year?.name ?? NO_VALUE_LABEL,
    period: cycle.period,
    dates: buildDateRange(cycle),
    progress: buildProgressText(cycle),
    status: getCycleStatusChip(cycle.status),
    to: { name: REVIEW_CYCLE_DETAIL_ROUTE_NAME, params: { cycleId: String(cycle.id) } },
  }))
}

function toTimestampText(timestamp) {
  return typeof timestamp === 'string' ? formatManilaTimestamp(timestamp) : NO_VALUE_LABEL
}

export function buildCycleInfoItems(cycle) {
  return [
    { label: 'School year', value: cycle.school_year?.name ?? NO_VALUE_LABEL },
    { label: 'Period', value: cycle.period },
    { label: 'Start date', value: formatDisplayDate(cycle.start_date) },
    { label: 'Due date', value: formatDisplayDate(cycle.due_date) },
    { label: 'Opened', value: toTimestampText(cycle.opened_at) },
    { label: 'Closed', value: toTimestampText(cycle.closed_at) },
    { label: 'Submitted', value: buildProgressText(cycle) },
  ]
}

export function buildProgressRows(progress) {
  if (!Array.isArray(progress)) return []
  return progress.map((progressRow) => ({
    key: `department-${progressRow.department?.id ?? 'none'}`,
    department: progressRow.department?.name ?? NO_DEPARTMENT_LABEL,
    total: progressRow.total,
    not_started: progressRow.not_started,
    in_review: progressRow.in_review,
    submitted: progressRow.submitted,
    acknowledged: progressRow.acknowledged,
    done: `${progressRow.submitted + progressRow.acknowledged} / ${progressRow.total}`,
  }))
}

export function buildProgressDepartmentOptions(progress) {
  if (!Array.isArray(progress)) return []
  return progress
    .filter((progressRow) => progressRow.department !== null)
    .map((progressRow) => ({ value: String(progressRow.department.id), label: progressRow.department.name }))
}

const CONFIRM_MESSAGE_BUILDERS = Object.freeze({
  [ACTION_OPEN]: (cycleName) =>
    `Open "${cycleName}"? A review is created for every active employee with a mapped template, and the mapped templates become frozen.`,
  [ACTION_CLOSE]: (cycleName) => `Close "${cycleName}"? No more reviews can be started in it.`,
  [ACTION_DELETE]: (cycleName) => `Delete "${cycleName}"? This cannot be undone.`,
})

export function buildCycleConfirmMessage(cycle, cycleAction) {
  const buildMessage = CONFIRM_MESSAGE_BUILDERS[cycleAction]
  return buildMessage ? buildMessage(cycle?.name) : ''
}
