import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { INACTIVE_SUFFIX } from '@/utils/journalEntryDisplay.js'
import { formatPeso, formatPesoFromCents, sumCents, toCents } from '@/utils/moneyDisplay.js'
import { canVoidPayment, getPaymentStatusChip } from '@/utils/paymentDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

// mirrors GovernmentClaim / GovernmentClaimLine statuses
export const CLAIM_STATUS_DRAFT = 'draft'
export const CLAIM_STATUS_SUBMITTED = 'submitted'
export const CLAIM_STATUS_SETTLED = 'settled'
export const CLAIM_STATUS_CANCELLED = 'cancelled'
export const LINE_STATUS_OPEN = 'open'
export const LINE_STATUS_PAID = 'paid'
export const LINE_STATUS_DISALLOWED = 'disallowed'

export const GOVERNMENT_CLAIM_STATUS_CHIPS = Object.freeze({
  [CLAIM_STATUS_DRAFT]: Object.freeze({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' }),
  [CLAIM_STATUS_SUBMITTED]: Object.freeze({ label: 'Submitted', colorClass: 'bg-warning-soft text-warning' }),
  [CLAIM_STATUS_SETTLED]: Object.freeze({ label: 'Settled', colorClass: 'bg-success-soft text-success' }),
  [CLAIM_STATUS_CANCELLED]: Object.freeze({ label: 'Cancelled', colorClass: 'bg-danger-soft text-danger' }),
})

export const CLAIM_LINE_STATUS_CHIPS = Object.freeze({
  [LINE_STATUS_OPEN]: Object.freeze({ label: 'Open', colorClass: 'bg-neutral-soft text-neutral' }),
  [LINE_STATUS_PAID]: Object.freeze({ label: 'Paid', colorClass: 'bg-success-soft text-success' }),
  [LINE_STATUS_DISALLOWED]: Object.freeze({ label: 'Disallowed', colorClass: 'bg-danger-soft text-danger' }),
})

export const CHANGED_AFTER_CLAIM_CHIP = Object.freeze({
  label: 'Changed after claim',
  colorClass: 'bg-warning-soft text-warning',
})

export const GOVERNMENT_CLAIM_COLUMNS = Object.freeze(
  [
    { key: 'claim_number', label: 'Claim no.' },
    { key: 'school_year', label: 'School year' },
    { key: 'program', label: 'Program' },
    { key: 'claim_date', label: 'Claim date' },
    { key: 'line_count', label: 'Students' },
    { key: 'claimed_total', label: 'Claimed' },
    { key: 'open_total', label: 'Open' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

const UNDONE_PREFIX = 'Undone: '
const NO_ASSESSMENT_TEXT = 'no current assessment'
const MIDDLE_DOT = ' · '

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function toChip(chipCatalog, status) {
  if (typeof status !== 'string') return null
  return Object.hasOwn(chipCatalog, status) ? chipCatalog[status] : null
}

export function getClaimStatusChip(status) {
  return toChip(GOVERNMENT_CLAIM_STATUS_CHIPS, status)
}

export function getClaimLineStatusChip(status) {
  return toChip(CLAIM_LINE_STATUS_CHIPS, status)
}

export function buildClaimRows(claimRows) {
  if (!Array.isArray(claimRows)) return []
  return claimRows.map((claimRow) => ({
    key: claimRow.id,
    claimId: claimRow.id,
    number: claimRow.claim_number,
    schoolYearName: claimRow.school_year?.name ?? NO_VALUE_LABEL,
    programName: claimRow.program?.name ?? NO_VALUE_LABEL,
    dateText: formatDisplayDate(claimRow.claim_date),
    lineCount: claimRow.line_count,
    claimedText: formatPeso(claimRow.claimed_total),
    openText: formatPeso(claimRow.open_total),
    chip: getClaimStatusChip(claimRow.status),
  }))
}

export function buildChangedAfterClaimText(claimLine) {
  if (claimLine?.is_changed_after_claim !== true) return ''
  const claimedText = `Claimed ${formatPeso(claimLine.claimed_amount)}`
  if (claimLine.current_assessment_id === null) return `${claimedText}${MIDDLE_DOT}${NO_ASSESSMENT_TEXT}`
  return `${claimedText}${MIDDLE_DOT}now ${formatPeso(claimLine.current_amount)}`
}

function buildLineReasonText(claimLine) {
  if (claimLine.status === LINE_STATUS_DISALLOWED) return claimLine.disallow_reason ?? ''
  const undoReason = claimLine.disallow_undo_reason ?? ''
  const isUndone = claimLine.status === LINE_STATUS_OPEN && undoReason !== ''
  return isUndone ? UNDONE_PREFIX + undoReason : ''
}

function buildLineRow(claimLine) {
  const changedText = buildChangedAfterClaimText(claimLine)
  return {
    key: claimLine.id,
    lineId: claimLine.id,
    studentName: formatEnrollmentStudentName(claimLine.student),
    lrn: claimLine.student?.lrn ?? '',
    referenceText: claimLine.reference_no || NO_VALUE_LABEL,
    claimedText: formatPeso(claimLine.claimed_amount),
    changedText,
    hasChanged: changedText !== '',
    statusChip: getClaimLineStatusChip(claimLine.status),
    reasonText: buildLineReasonText(claimLine),
    canDisallow: claimLine.can_disallow === true,
    canUndo: claimLine.can_undo_disallowance === true,
  }
}

export function buildClaimLineRows(claim) {
  if (!isRecordObject(claim) || !Array.isArray(claim.lines)) return []
  return claim.lines.map(buildLineRow)
}

export function buildClaimTotalItems(claim) {
  return [
    { key: 'claimed', label: 'Claimed', text: formatPeso(claim?.claimed_total) },
    { key: 'collected', label: 'Collected', text: formatPeso(claim?.collected_total) },
    { key: 'disallowed', label: 'Disallowed', text: formatPeso(claim?.disallowed_total) },
    { key: 'open', label: 'Open', text: formatPeso(claim?.open_total) },
  ]
}

export function readClaimActions(claim) {
  return {
    canEditLines: claim?.can_edit_lines === true,
    canSubmit: claim?.can_submit === true,
    canCancel: claim?.can_cancel === true,
    canRecordCollection: claim?.can_record_collection === true,
  }
}

function buildBankAccountText(bankAccount) {
  if (!isRecordObject(bankAccount)) return NO_VALUE_LABEL
  return `${bankAccount.code}${MIDDLE_DOT}${bankAccount.name}`
}

function buildLineCountText(collection) {
  const lineCount = Array.isArray(collection.lines) ? collection.lines.length : 0
  return `${lineCount} ${lineCount === 1 ? 'student' : 'students'}`
}

function buildCollectionRow(collection) {
  return {
    key: collection.id,
    collectionId: collection.id,
    dateText: formatDisplayDate(collection.collection_date),
    amountText: formatPeso(collection.amount),
    referenceText: collection.reference_no || NO_VALUE_LABEL,
    bankAccountText: buildBankAccountText(collection.bank_account),
    lineCountText: buildLineCountText(collection),
    recordedByText: collection.recorded_by?.name ?? NO_VALUE_LABEL,
    statusChip: getPaymentStatusChip(collection),
    canVoid: canVoidPayment(collection),
    voidReasonText: collection.void_reason ?? '',
  }
}

export function buildCollectionRows(claim) {
  if (!isRecordObject(claim) || !Array.isArray(claim.collections)) return []
  return claim.collections.map(buildCollectionRow)
}

function listPrintableLines(claim) {
  if (!isRecordObject(claim) || !Array.isArray(claim.lines)) return []
  return claim.lines.filter((claimLine) => claimLine.status !== LINE_STATUS_DISALLOWED)
}

export function buildClaimPrintRows(claim) {
  return listPrintableLines(claim).map((claimLine, lineIndex) => ({
    key: claimLine.id,
    number: lineIndex + 1,
    studentName: formatEnrollmentStudentName(claimLine.student),
    lrn: claimLine.student?.lrn ?? '',
    referenceText: claimLine.reference_no || NO_VALUE_LABEL,
    amountText: formatPeso(claimLine.claimed_amount),
  }))
}

export function buildClaimPrintTotalText(claim) {
  const lineCents = listPrintableLines(claim).map((claimLine) => toCents(claimLine.claimed_amount) ?? 0)
  return formatPesoFromCents(sumCents(lineCents) ?? 0)
}

export function buildSubmitClaimConfirmText(claim) {
  return `Submit ${claim?.claim_number}? Its ${claim?.line_count} students (${formatPeso(claim?.claimed_total)}) will be frozen.`
}

export function buildCancelClaimConfirmText(claim) {
  return `Cancel draft ${claim?.claim_number}? Its students can be claimed again.`
}

function toActiveProgramOption(program) {
  return { id: program.id, name: program.name }
}

function toAnyProgramOption(program) {
  const inactiveSuffix = program.is_active === true ? '' : INACTIVE_SUFFIX
  return { id: program.id, name: program.name + inactiveSuffix }
}

export function listProgramOptions(programs, isActiveOnly) {
  if (!Array.isArray(programs)) return []
  if (isActiveOnly) return programs.filter((program) => program.is_active === true).map(toActiveProgramOption)
  return programs.map(toAnyProgramOption)
}
