import { CHANGE_REQUEST_FIELDS } from '@/utils/changeRequestForm.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const FIELD_SEPARATOR = ', '
const PART_SEPARATOR = ' · '
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'

export const CHANGE_DECISION_APPROVE = 'approve'
export const CHANGE_DECISION_REJECT = 'reject'
export const CHANGE_DECISION_CANCEL = 'cancel'
const DECISION_VERBS = Object.freeze({ approve: 'Approve', reject: 'Reject' })

// same words as buildPersonalRows
export const CHANGE_REQUEST_FIELD_LABELS = Object.freeze({
  address: 'Address',
  contact: 'Contact',
  personal_email: 'Personal email',
  emergency_contact_name: 'Emergency contact',
  emergency_contact_relationship: 'Emergency relationship',
  emergency_contact_number: 'Emergency number',
})

// mirrors be EmployeeChangeRequest statuses
export const CHANGE_REQUEST_STATUS_OPTIONS = Object.freeze(
  [
    { value: 'pending', label: 'Pending' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'cancelled', label: 'Cancelled' },
  ].map((statusOption) => Object.freeze(statusOption)),
)

const STATUS_CHIPS = Object.freeze({
  pending: Object.freeze({ label: 'Pending', colorClass: 'bg-warning-soft text-warning' }),
  approved: Object.freeze({ label: 'Approved', colorClass: 'bg-success-soft text-success' }),
  rejected: Object.freeze({ label: 'Rejected', colorClass: 'bg-danger-soft text-danger' }),
  cancelled: Object.freeze({ label: 'Cancelled', colorClass: NEUTRAL_CHIP_CLASS }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })

// mirrors be EmployeeChangeRequest event actions
const EVENT_ACTION_LABELS = Object.freeze({
  create: 'Filed',
  approve: 'Approved',
  reject: 'Rejected',
  cancel: 'Cancelled',
})

export const CHANGE_REQUEST_COLUMNS = Object.freeze(
  [
    { key: 'employee', label: 'Employee' },
    { key: 'fields', label: 'Fields' },
    { key: 'filed', label: 'Filed' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export const OWN_CHANGE_REQUEST_COLUMNS = Object.freeze(
  [
    { key: 'filed', label: 'Filed' },
    { key: 'requested', label: 'Requested' },
    { key: 'status', label: 'Status' },
    { key: 'decided', label: 'Decided' },
  ].map((column) => Object.freeze(column)),
)

export function getChangeRequestStatusChip(status) {
  return STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

function toValueText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined || fieldValue === '') return NO_VALUE_LABEL
  return String(fieldValue)
}

function listRequestedFields(changeRequest) {
  const requestedValues = changeRequest?.requested_values
  if (requestedValues === null || typeof requestedValues !== 'object') return []
  return CHANGE_REQUEST_FIELDS.filter((fieldKey) => fieldKey in requestedValues)
}

function buildFieldsText(changeRequest) {
  return listRequestedFields(changeRequest)
    .map((fieldKey) => CHANGE_REQUEST_FIELD_LABELS[fieldKey])
    .join(FIELD_SEPARATOR)
}

function buildRequestedText(changeRequest) {
  return listRequestedFields(changeRequest)
    .map((fieldKey) => `${CHANGE_REQUEST_FIELD_LABELS[fieldKey]}: ${toValueText(changeRequest.requested_values[fieldKey])}`)
    .join(PART_SEPARATOR)
}

function buildChangeRequestRow(changeRequest) {
  const decidedStamp = changeRequest.decided_at ?? changeRequest.cancelled_at
  return {
    key: `change-request-${changeRequest.id}`,
    id: changeRequest.id,
    employee: formatEmployeeName(changeRequest.employee),
    employeeNo: changeRequest.employee?.employee_no ?? '',
    fields: buildFieldsText(changeRequest),
    requested: buildRequestedText(changeRequest),
    filed: formatManilaTimestamp(changeRequest.created_at),
    decided: formatManilaTimestamp(decidedStamp),
    statusChip: getChangeRequestStatusChip(changeRequest.status),
    canCancel: changeRequest.can_cancel === true,
    canDecide: changeRequest.can_decide === true,
  }
}

export function buildChangeRequestRows(changeRequests) {
  if (!Array.isArray(changeRequests)) return []
  return changeRequests.map(buildChangeRequestRow)
}

export function buildChangeValueRows(changeRequest) {
  return listRequestedFields(changeRequest).map((fieldKey) => ({
    key: fieldKey,
    label: CHANGE_REQUEST_FIELD_LABELS[fieldKey],
    currentText: toValueText(changeRequest.current_values?.[fieldKey]),
    requestedText: toValueText(changeRequest.requested_values[fieldKey]),
  }))
}

function buildPayloadText(payload) {
  if (!Array.isArray(payload?.fields)) return ''
  return payload.fields.map((fieldKey) => CHANGE_REQUEST_FIELD_LABELS[fieldKey] ?? fieldKey).join(FIELD_SEPARATOR)
}

export function buildChangeRequestEventRows(changeRequestDetail) {
  if (!Array.isArray(changeRequestDetail?.events)) return []
  return changeRequestDetail.events.map((requestEvent) => ({
    key: `event-${requestEvent.id}`,
    actionText: EVENT_ACTION_LABELS[requestEvent.action] ?? NO_VALUE_LABEL,
    actorName: requestEvent.actor?.name ?? NO_VALUE_LABEL,
    timeText: formatManilaTimestamp(requestEvent.created_at),
    payloadText: buildPayloadText(requestEvent.payload),
  }))
}

export function buildChangeDecisionMessage(changeRequest, decision) {
  const fieldsText = buildFieldsText(changeRequest)
  if (decision === CHANGE_DECISION_CANCEL) return `Cancel your change request (${fieldsText})?`
  const decisionVerb = DECISION_VERBS[decision] ?? DECISION_VERBS[CHANGE_DECISION_APPROVE]
  return `${decisionVerb} the change request of ${formatEmployeeName(changeRequest?.employee)} (${fieldsText})?`
}
