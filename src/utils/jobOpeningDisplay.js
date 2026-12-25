import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { EMPLOYMENT_TYPE_OPTIONS, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const STATUS_OPEN = 'open'
const STATUS_ON_HOLD = 'on_hold'
const STATUS_CLOSED = 'closed'
const TITLE_DEPARTMENT_SEPARATOR = ' — '

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

// mirrors be JobOpening::STATUSES
export const OPENING_STATUS_OPTIONS = freezeOptions([
  { value: 'draft', label: 'Draft' },
  { value: STATUS_OPEN, label: 'Open' },
  { value: STATUS_ON_HOLD, label: 'On hold' },
  { value: STATUS_CLOSED, label: 'Closed' },
])

// mirrors be JobOpening::TARGET_STATUSES (draft is never a target)
export const TARGET_STATUSES = Object.freeze([STATUS_OPEN, STATUS_ON_HOLD, STATUS_CLOSED])

const STATUS_CHIPS = Object.freeze({
  [STATUS_OPEN]: Object.freeze({ label: 'Open', colorClass: SUCCESS_CHIP_CLASS }),
  [STATUS_ON_HOLD]: Object.freeze({ label: 'On hold', colorClass: WARNING_CHIP_CLASS }),
  [STATUS_CLOSED]: Object.freeze({ label: 'Closed', colorClass: NEUTRAL_CHIP_CLASS }),
  draft: Object.freeze({ label: 'Draft', colorClass: NEUTRAL_CHIP_CLASS }),
})

export const JOB_OPENING_COLUMNS = Object.freeze(
  [
    { key: 'title', label: 'Opening' },
    { key: 'employment_type', label: 'Type' },
    { key: 'slots', label: 'Slots' },
    { key: 'application_count', label: 'Applicants' },
    { key: 'status', label: 'Status' },
    { key: 'opened_on', label: 'Opened' },
  ].map((column) => Object.freeze(column)),
)

function toDisplayDate(isoDate) {
  return typeof isoDate === 'string' && isoDate !== '' ? formatDisplayDate(isoDate) : NO_VALUE_LABEL
}

function toDisplayText(fieldValue) {
  return typeof fieldValue === 'string' && fieldValue.trim() !== '' ? fieldValue : NO_VALUE_LABEL
}

export function getOpeningStatusChip(status) {
  return STATUS_CHIPS[status] ?? Object.freeze({ label: String(status), colorClass: NEUTRAL_CHIP_CLASS })
}

export function formatOpeningTitle(opening) {
  const positionTitle = opening?.position?.title ?? `Opening #${opening?.id}`
  const departmentName = opening?.department?.name
  return departmentName ? `${positionTitle}${TITLE_DEPARTMENT_SEPARATOR}${departmentName}` : positionTitle
}

export function buildJobOpeningRows(openings) {
  if (!Array.isArray(openings)) return []
  return openings.map((opening) => ({
    id: opening.id,
    title: formatOpeningTitle(opening),
    employment_type: getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, opening.employment_type),
    slots: opening.slots,
    application_count: opening.application_count,
    status: opening.status,
    opened_on: toDisplayDate(opening.opened_on),
  }))
}

export function buildOpeningInfoItems(opening) {
  return [
    { label: 'Type', value: getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, opening.employment_type) },
    { label: 'Slots', value: String(opening.slots) },
    { label: 'Demo teaching', value: opening.requires_demo_teaching === true ? 'Yes' : 'No' },
    { label: 'Opened', value: toDisplayDate(opening.opened_on) },
    { label: 'Closed', value: toDisplayDate(opening.closed_on) },
    { label: 'Description', value: toDisplayText(opening.description) },
    { label: 'Qualifications', value: toDisplayText(opening.qualifications) },
  ]
}

function buildActionLabel(targetStatus, currentStatus) {
  if (targetStatus === STATUS_OPEN) return currentStatus === 'draft' ? 'Open' : 'Reopen'
  if (targetStatus === STATUS_ON_HOLD) return 'Put on hold'
  return 'Close'
}

export function listOpeningStatusActions(status) {
  return TARGET_STATUSES.filter((targetStatus) => targetStatus !== status).map((targetStatus) => ({
    status: targetStatus,
    label: buildActionLabel(targetStatus, status),
  }))
}

export function canDeleteOpening(opening) {
  return opening?.application_count === 0
}
