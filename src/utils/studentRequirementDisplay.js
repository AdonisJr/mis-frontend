import { STUDENT_ADMISSION_TYPE_OPTIONS } from '@/utils/studentForm.js'
import { STATUS_PENDING, STATUS_SUBMITTED, STATUS_WAIVED } from '@/utils/studentRequirementForm.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const REQUIREMENT_STATUS_OPTIONS = Object.freeze([
  Object.freeze({ value: STATUS_PENDING, label: 'Pending' }),
  Object.freeze({ value: STATUS_SUBMITTED, label: 'Submitted' }),
  Object.freeze({ value: STATUS_WAIVED, label: 'Waived' }),
])

export const INCOMPLETE_BADGE_LABEL = 'Incomplete requirements'
export const NO_STATUS_CHANGE_PREFIX = 'Status unchanged'

const STATUS_CHIPS = Object.freeze({
  [STATUS_PENDING]: Object.freeze({ label: 'Pending', colorClass: 'bg-warning-soft text-warning' }),
  [STATUS_SUBMITTED]: Object.freeze({ label: 'Submitted', colorClass: 'bg-success-soft text-success' }),
  [STATUS_WAIVED]: Object.freeze({ label: 'Waived', colorClass: 'bg-neutral-soft text-neutral' }),
})
const BYTES_PER_KB = 1024
const BYTES_PER_MB = 1024 * 1024
const CHANGED_FIELD_SEPARATOR = ', '

export const HISTORY_TIMESTAMP_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Manila',
})

export function getRequirementStatusChip(status) {
  return STATUS_CHIPS[status] ?? STATUS_CHIPS[STATUS_PENDING]
}

function getStatusLabel(status) {
  return STATUS_CHIPS[status]?.label ?? status
}

export function isIncompleteCount(countValue) {
  return Number.isInteger(countValue) && countValue > 0
}

export function formatIncompleteBadge(countValue) {
  return isIncompleteCount(countValue) ? `${INCOMPLETE_BADGE_LABEL} (${countValue})` : ''
}

export function buildEnrollWarningText(countValue) {
  if (!isIncompleteCount(countValue)) return ''
  const itemText = countValue === 1 ? '1 required item is' : `${countValue} required items are`
  return `${itemText} still pending. You can still enroll this student.`
}

export function formatReceivedBy(requirementItem) {
  return requirementItem?.received_by?.name ?? NO_VALUE_LABEL
}

export function formatFileSize(sizeBytes) {
  if (!Number.isFinite(sizeBytes) || sizeBytes < 0) return NO_VALUE_LABEL
  if (sizeBytes >= BYTES_PER_MB) return `${(sizeBytes / BYTES_PER_MB).toFixed(1)} MB`
  if (sizeBytes >= BYTES_PER_KB) return `${Math.round(sizeBytes / BYTES_PER_KB)} KB`
  return `${sizeBytes} B`
}

function buildStatusText(historyEntry) {
  const oldLabel = getStatusLabel(historyEntry.old_status)
  const newLabel = getStatusLabel(historyEntry.new_status)
  if (historyEntry.old_status === historyEntry.new_status) return `${NO_STATUS_CHANGE_PREFIX} (${newLabel})`
  return `${oldLabel} → ${newLabel}`
}

function buildChangedText(historyEntry) {
  const changedFields = Array.isArray(historyEntry.changed_fields) ? historyEntry.changed_fields : []
  if (changedFields.length === 0) return ''
  const fieldNames = changedFields.map((fieldName) => String(fieldName).replaceAll('_', ' '))
  return `Changed: ${fieldNames.join(CHANGED_FIELD_SEPARATOR)}`
}

function formatHistoryTime(createdAt) {
  const createdDate = new Date(createdAt)
  if (Number.isNaN(createdDate.getTime())) return NO_VALUE_LABEL
  return HISTORY_TIMESTAMP_FORMAT.format(createdDate)
}

export function buildHistoryLine(historyEntry) {
  return {
    key: historyEntry.id,
    statusText: buildStatusText(historyEntry),
    changedText: buildChangedText(historyEntry),
    byText: `by ${historyEntry.user?.name ?? NO_VALUE_LABEL}`,
    whenText: formatHistoryTime(historyEntry.created_at),
  }
}

export function formatAdmissionType(admissionType) {
  const matchedOption = STUDENT_ADMISSION_TYPE_OPTIONS.find((option) => option.value === admissionType)
  return matchedOption?.label ?? NO_VALUE_LABEL
}
