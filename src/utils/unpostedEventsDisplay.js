import { formatPeriodLabelFromDate } from '@/utils/accountingPeriodDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'

export const UNPOSTED_EVENT_COLUMNS = Object.freeze(
  [
    { key: 'type', label: 'Event' },
    { key: 'date', label: 'Date' },
    { key: 'student', label: 'Student' },
    { key: 'amount', label: 'Amount' },
    { key: 'reason', label: 'Reason' },
  ].map((column) => Object.freeze(column)),
)

export const UNPOSTED_TYPE_LABELS = Object.freeze({
  assessment: 'Assessment',
  assessment_reversal: 'Re-assessment reversal',
  payment: 'Payment',
  payment_void: 'Payment void',
  closeout_over_short: 'Day-end over/short',
  bank_deposit: 'Bank deposit',
  bank_deposit_void: 'Bank deposit void',
  government_collection: 'Government collection',
  government_collection_void: 'Government collection void',
  government_disallowance: 'Government disallowance',
  government_disallowance_undo: 'Government disallowance undo',
  disbursement_voucher: 'Disbursement voucher',
  disbursement_voucher_void: 'Disbursement voucher void',
  payroll_run: 'Payroll run',
  payroll_payment: 'Payroll payment',
})

export const UNPOSTED_REASON_LABELS = Object.freeze({
  mapping_missing: 'Account mapping missing',
  account_inactive: 'Mapped account inactive',
  not_posted: 'Not posted yet',
  amount_over_limit: 'Amount above limit',
  posting_refused: 'Refused by the journal',
  unexpected_error: 'Unexpected error',
  loan_refused: 'Loan no longer covers the deduction',
})

export const UNPOSTED_REASON_PERIOD_CLOSED = 'period_closed'

export const ALL_POSTED_TEXT = 'Everything is posted. No billing or payroll events are waiting.'
export const POST_PENDING_TITLE = 'Post pending events'
export const POST_PENDING_CONFIRM_MESSAGE =
  'Post all pending billing and payroll events to the journal? Each posts with its own historical date.'
export const NOTHING_TO_POST_TEXT = 'Nothing to post.'

export const TOAST_KIND_SUCCESS = 'success'
export const TOAST_KIND_WARNING = 'warning'
export const TOAST_KIND_ERROR = 'error'
export const TOAST_KIND_INFO = 'info'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function formatUnpostedType(eventType) {
  if (typeof eventType !== 'string') return ''
  return UNPOSTED_TYPE_LABELS[eventType] ?? eventType
}

function formatPeriodClosedReason(unpostedEvent) {
  const periodLabel = formatPeriodLabelFromDate(unpostedEvent.date)
  if (periodLabel === '') return ''
  return `Period closed — reopen ${periodLabel} or post a manual adjustment`
}

export function formatUnpostedReason(unpostedEvent) {
  const reasonCode = unpostedEvent?.reason
  const periodClosedText = reasonCode === UNPOSTED_REASON_PERIOD_CLOSED ? formatPeriodClosedReason(unpostedEvent) : ''
  if (periodClosedText !== '') return periodClosedText
  if (Object.hasOwn(UNPOSTED_REASON_LABELS, reasonCode)) return UNPOSTED_REASON_LABELS[reasonCode]
  return unpostedEvent?.reason_message || reasonCode || ''
}

export function buildUnpostedRows(unpostedEvents) {
  if (!Array.isArray(unpostedEvents)) return []
  return unpostedEvents.map((unpostedEvent) => ({
    key: `${unpostedEvent.type}-${unpostedEvent.source_id}`,
    type: formatUnpostedType(unpostedEvent.type),
    date: formatDisplayDate(unpostedEvent.date),
    student: formatEnrollmentStudentName(unpostedEvent.student),
    amount: formatPeso(unpostedEvent.amount),
    reason: formatUnpostedReason(unpostedEvent),
  }))
}

function readFailures(postPendingResponse) {
  const failures = isRecordObject(postPendingResponse) ? postPendingResponse.failures : null
  return Array.isArray(failures) ? failures : []
}

function readCount(postPendingResponse, countKey) {
  const count = isRecordObject(postPendingResponse) ? postPendingResponse[countKey] : 0
  return Number.isInteger(count) && count > 0 ? count : 0
}

function readFailedCount(postPendingResponse) {
  return Math.max(readCount(postPendingResponse, 'failed_count'), readFailures(postPendingResponse).length)
}

function buildPostedText(postedCount, failedCount) {
  if (postedCount === 0 && failedCount === 0) return NOTHING_TO_POST_TEXT
  if (postedCount === 0) return ''
  return postedCount === 1 ? 'Posted 1 event.' : `Posted ${postedCount} events.`
}

function buildSkippedText(skippedCount) {
  if (skippedCount === 0) return ''
  return skippedCount === 1 ? 'Skipped 1 event in a closed period.' : `Skipped ${skippedCount} events in closed periods.`
}

function buildFailedLine(failedRow) {
  return { key: failedRow.key, text: `${failedRow.type} · ${failedRow.date} · ${failedRow.student} — ${failedRow.reason}` }
}

export function buildPostPendingSummary(postPendingResponse) {
  const postedCount = readCount(postPendingResponse, 'posted_count')
  const failedCount = readFailedCount(postPendingResponse)
  const skippedCount = readCount(postPendingResponse, 'skipped_count')
  const failedLines = buildUnpostedRows(readFailures(postPendingResponse)).map(buildFailedLine)
  const postedText = buildPostedText(postedCount, failedCount)
  return {
    postedText: postedText === NOTHING_TO_POST_TEXT && skippedCount > 0 ? '' : postedText,
    failedText: failedCount === 0 ? '' : `${failedCount} could not be posted:`,
    skippedText: buildSkippedText(skippedCount),
    failedLines,
  }
}

export function buildPostPendingToastText(postSummary) {
  const toastParts = [postSummary?.postedText, postSummary?.failedText, postSummary?.skippedText]
  return toastParts.filter((toastPart) => Boolean(toastPart)).join(' ')
}

export function pickPostPendingToastKind(postPendingResponse) {
  const postedCount = readCount(postPendingResponse, 'posted_count')
  const hasFailures = readFailedCount(postPendingResponse) > 0
  if (postedCount > 0) return hasFailures ? TOAST_KIND_WARNING : TOAST_KIND_SUCCESS
  return hasFailures ? TOAST_KIND_ERROR : TOAST_KIND_INFO
}
