import { formatAttendanceTime, getManilaTodayIso } from '@/utils/attendanceDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

const PENDING_STATUS = 'pending'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const PART_SEPARATOR = ' · '
const TIME_RANGE_SEPARATOR = ' – '

export const REQUEST_STATUS_OPTIONS = freezeEntries([
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
])

const REQUEST_STATUS_CHIPS = Object.freeze({
  pending: Object.freeze({ label: 'Pending', colorClass: 'bg-warning-soft text-warning' }),
  approved: Object.freeze({ label: 'Approved', colorClass: 'bg-success-soft text-success' }),
  rejected: Object.freeze({ label: 'Rejected', colorClass: 'bg-danger-soft text-danger' }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })

export const CORRECTION_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'date', label: 'Date' },
  { key: 'times', label: 'Times' },
  { key: 'reason', label: 'Reason' },
  { key: 'requested_by', label: 'Entered by' },
  { key: 'status', label: 'Status' },
])

export const OVERTIME_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'date', label: 'Date' },
  { key: 'hours', label: 'Hours' },
  { key: 'reason', label: 'Reason' },
  { key: 'requested_by', label: 'Entered by' },
  { key: 'status', label: 'Status' },
])

// mirrors be TimeCorrection / OvertimeRequest event actions
export const EVENT_ACTION_LABELS = Object.freeze({
  create: 'Entered',
  approve: 'Approved',
  reject: 'Rejected',
})

export const DECISION_APPROVE = 'approve'
export const DECISION_REJECT = 'reject'
export const REQUEST_KIND_CORRECTION = 'correction'
export const REQUEST_KIND_OVERTIME = 'overtime'
const DECISION_VERBS = Object.freeze({ approve: 'Approve', reject: 'Reject' })
const KIND_LABELS = Object.freeze({ correction: 'correction', overtime: 'overtime request' })

export function getRequestStatusChip(status) {
  return REQUEST_STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

function formatOptionalTime(timeValue) {
  return timeValue === null || timeValue === undefined ? NO_VALUE_LABEL : formatAttendanceTime(timeValue)
}

export function formatCorrectionTimes(correction) {
  return `In ${formatOptionalTime(correction?.time_in)}${PART_SEPARATOR}Out ${formatOptionalTime(correction?.time_out)}`
}

export function formatManilaTimestamp(isoText) {
  if (typeof isoText !== 'string') return NO_VALUE_LABEL
  const manilaDate = getManilaTodayIso(new Date(isoText))
  if (manilaDate === '') return NO_VALUE_LABEL
  return `${formatDisplayDate(manilaDate)} ${formatAttendanceTime(isoText)}`
}

function formatHours(hoursValue) {
  const hoursNumber = Number(hoursValue)
  return Number.isFinite(hoursNumber) ? `${hoursNumber.toFixed(2)} h` : NO_VALUE_LABEL
}

function buildRequestRow(request) {
  return {
    key: `request-${request.id}`,
    id: request.id,
    employee: formatEmployeeName(request.employee),
    employeeNo: request.employee?.employee_no ?? '',
    date: formatDisplayDate(request.date),
    reason: request.reason,
    requested_by: request.requested_by?.name ?? NO_VALUE_LABEL,
    statusChip: getRequestStatusChip(request.status),
  }
}

export function buildCorrectionRows(corrections) {
  if (!Array.isArray(corrections)) return []
  return corrections.map((correction) => ({ ...buildRequestRow(correction), times: formatCorrectionTimes(correction) }))
}

export function buildOvertimeRows(requests) {
  if (!Array.isArray(requests)) return []
  return requests.map((request) => ({ ...buildRequestRow(request), hours: formatHours(request.hours) }))
}

export function canDecideRequest(request) {
  return request?.status === PENDING_STATUS && request?.can_decide === true
}

function formatTimePair(firstTime, secondTime) {
  return formatOptionalTime(firstTime) + TIME_RANGE_SEPARATOR + formatOptionalTime(secondTime)
}

function formatEventPayload(payload) {
  if (payload === null || typeof payload !== 'object') return ''
  if ('hours' in payload) return formatHours(payload.hours)
  if (!('after' in payload)) return formatCorrectionTimes(payload)
  const beforeText = payload.before ? formatTimePair(payload.before.first_in, payload.before.last_out) : NO_VALUE_LABEL
  return `Before ${beforeText}${PART_SEPARATOR}After ${formatTimePair(payload.after?.time_in, payload.after?.time_out)}`
}

export function buildRequestEventRows(requestDetail) {
  if (!Array.isArray(requestDetail?.events)) return []
  return requestDetail.events.map((requestEvent) => ({
    key: `event-${requestEvent.id}`,
    actionText: EVENT_ACTION_LABELS[requestEvent.action] ?? NO_VALUE_LABEL,
    actorName: requestEvent.actor?.name ?? NO_VALUE_LABEL,
    timeText: formatManilaTimestamp(requestEvent.created_at),
    payloadText: formatEventPayload(requestEvent.payload),
  }))
}

export function buildDecisionMessage(request, decision) {
  const kindLabel = request?.hours === undefined ? KIND_LABELS[REQUEST_KIND_CORRECTION] : KIND_LABELS[REQUEST_KIND_OVERTIME]
  const decisionVerb = DECISION_VERBS[decision] ?? DECISION_VERBS[DECISION_APPROVE]
  return `${decisionVerb} the ${kindLabel} for ${formatEmployeeName(request?.employee)} on ${formatDisplayDate(request?.date)}?`
}
