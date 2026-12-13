import { formatEmployeeName, buildEmployeeOptionLabel, isSeparatedEmployee } from '@/utils/hrEmployeeDisplay.js'
import {
  formatDaysByYear,
  formatLeaveDays,
  formatLeaveRange,
  getLeaveRequestStatusChip,
} from '@/utils/leaveDisplay.js'
import { buildMaxDaysMessage, isOverRequestLimit } from '@/utils/leaveRequestForm.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const PART_SEPARATOR = ' · '
const SEPARATED_SUFFIX = ' (separated)'
const NO_WORKING_DAYS_TEXT = 'This range has no working days.'
const ZERO_DAYS_CENTS = 0

export const LEAVE_REQUEST_COLUMNS = Object.freeze(
  [
    { key: 'employee', label: 'Employee' },
    { key: 'type', label: 'Leave type' },
    { key: 'dates', label: 'Dates' },
    { key: 'days', label: 'Days' },
    { key: 'requested_by', label: 'Entered by' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

// mirrors be LeaveRequest event actions
export const LEAVE_EVENT_ACTION_LABELS = Object.freeze({
  create: 'Entered',
  approve: 'Approved',
  reject: 'Rejected',
  cancel: 'Cancelled',
})

export const LEAVE_ACTION_APPROVE = 'approve'
export const LEAVE_ACTION_REJECT = 'reject'
export const LEAVE_ACTION_CANCEL = 'cancel'
const ACTION_VERBS = Object.freeze({ approve: 'Approve', reject: 'Reject', cancel: 'Cancel' })

function buildTypeText(leaveType) {
  if (!leaveType) return NO_VALUE_LABEL
  return `${leaveType.code}${PART_SEPARATOR}${leaveType.name}`
}

export function buildLeaveRequestRows(requests) {
  if (!Array.isArray(requests)) return []
  return requests.map((request) => ({
    key: `leave-request-${request.id}`,
    id: request.id,
    employee: formatEmployeeName(request.employee),
    employeeNo: request.employee?.employee_no ?? '',
    type: buildTypeText(request.leave_type),
    dates: formatLeaveRange(request),
    days: formatLeaveDays(request.days),
    reason: request.reason,
    requested_by: request.requested_by?.name ?? NO_VALUE_LABEL,
    statusChip: getLeaveRequestStatusChip(request.status),
  }))
}

function formatCreditedText(credited) {
  return Object.keys(credited)
    .sort()
    .map((yearKey) => `Returned ${formatLeaveDays(credited[yearKey])} (${yearKey})`)
    .join(PART_SEPARATOR)
}

function formatEventPayload(payload) {
  if (payload === null || typeof payload !== 'object') return ''
  if ('days' in payload) return formatLeaveDays(payload.days)
  if (payload.credited && typeof payload.credited === 'object') return formatCreditedText(payload.credited)
  return ''
}

export function buildLeaveEventRows(requestDetail) {
  if (!Array.isArray(requestDetail?.events)) return []
  return requestDetail.events.map((requestEvent) => ({
    key: `event-${requestEvent.id}`,
    actionText: LEAVE_EVENT_ACTION_LABELS[requestEvent.action] ?? NO_VALUE_LABEL,
    actorName: requestEvent.actor?.name ?? NO_VALUE_LABEL,
    timeText: formatManilaTimestamp(requestEvent.created_at),
    payloadText: formatEventPayload(requestEvent.payload),
  }))
}

export function buildLeaveDecisionMessage(request, action) {
  const actionVerb = ACTION_VERBS[action] ?? ACTION_VERBS[LEAVE_ACTION_APPROVE]
  const typeName = request?.leave_type?.name ?? NO_VALUE_LABEL
  return `${actionVerb} the ${typeName} leave for ${formatEmployeeName(request?.employee)} (${formatLeaveRange(request)})?`
}

function buildCountSentence(dayCountResponse) {
  if (toSignedCents(dayCountResponse.days) === ZERO_DAYS_CENTS) return NO_WORKING_DAYS_TEXT
  const byYearText = formatDaysByYear(dayCountResponse.days_by_year)
  const yearSuffix = byYearText === '' ? '' : ` (${byYearText})`
  return `Counts ${formatLeaveDays(dayCountResponse.days)}${yearSuffix}.`
}

export function buildDayCountText(dayCountResponse, leaveTypeOption) {
  if (dayCountResponse === null || dayCountResponse === undefined) return ''
  if (isOverRequestLimit(dayCountResponse, leaveTypeOption)) return buildMaxDaysMessage(leaveTypeOption.maxDaysPerRequest)
  const limitText = leaveTypeOption?.maxDaysPerRequest
  if (!limitText) return buildCountSentence(dayCountResponse)
  return `${buildCountSentence(dayCountResponse)} Limit: ${formatLeaveDays(limitText)} per request.`
}

export function buildLeaveEmployeeOptions(employees) {
  if (!Array.isArray(employees)) return []
  return employees.map((employee) => ({
    value: String(employee.id),
    label: buildEmployeeOptionLabel(employee) + (isSeparatedEmployee(employee) ? SEPARATED_SUFFIX : ''),
  }))
}
