import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { formatRunNumber, formatRunPeriod, pluralizeEmployeeCount } from '@/utils/payrollRunDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be PayrollPayslip delivery statuses
export const PAYSLIP_STATUS_NOT_SENT = 'not_sent'
export const PAYSLIP_STATUS_QUEUED = 'queued'
export const PAYSLIP_STATUS_SENT = 'sent'
export const PAYSLIP_STATUS_FAILED = 'failed'
export const PAYSLIP_STATUS_SKIPPED = 'skipped'

const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const PAYSLIP_STATUS_CHIPS = Object.freeze({
  [PAYSLIP_STATUS_NOT_SENT]: Object.freeze({ label: 'Not sent', colorClass: NEUTRAL_CHIP_CLASS }),
  [PAYSLIP_STATUS_QUEUED]: Object.freeze({ label: 'Queued', colorClass: 'bg-warning-soft text-warning' }),
  [PAYSLIP_STATUS_SENT]: Object.freeze({ label: 'Sent', colorClass: 'bg-success-soft text-success' }),
  [PAYSLIP_STATUS_FAILED]: Object.freeze({ label: 'Failed', colorClass: 'bg-danger-soft text-danger' }),
  [PAYSLIP_STATUS_SKIPPED]: Object.freeze({ label: 'Skipped', colorClass: NEUTRAL_CHIP_CLASS }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })

export const RUN_PAYSLIP_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'net', label: 'Net pay' },
  { key: 'file', label: 'Payslip' },
  { key: 'status', label: 'Email' },
  { key: 'sent', label: 'Sent' },
])
export const EMPLOYEE_PAYSLIP_COLUMNS = freezeEntries([
  { key: 'run', label: 'Run no.' },
  { key: 'period', label: 'Period' },
  { key: 'pay_date', label: 'Pay date' },
  { key: 'net', label: 'Net pay' },
  { key: 'status', label: 'Email' },
])

export const MAIL_LOG_NOTE =
  'Mail is set to log only on this server: payslips marked Sent were written to the server log, not delivered.'
export const PAYSLIP_DOWNLOAD_NOTE = 'Each download is logged in the history of every employee in the file.'

const FILE_READY_TEXT = 'Ready'
const FILE_FAILED_TEXT = 'Failed'
const FILE_MISSING_TEXT = 'Not generated'
const ROW_KEY_PREFIX = 'line-'
const PAYSLIP_FILE_PREFIX = 'payslip-'
const RUN_PAYSLIPS_FILE_PREFIX = 'payslips-'
const PDF_SUFFIX = '.pdf'
const EMAIL_SCOPE_FAILED = 'failed'
const PROTECTION_SENTENCE =
  'Each gets a PDF protected with their employee no. and birth date (MMDD). Employees with no email address or no birth date are skipped.'
const MISSING_NOTE_SUFFIX = ' not generated yet. They are built in the background after approval; use Generate missing if they stay missing.'

export function getPayslipStatusChip(status) {
  return PAYSLIP_STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

function readFileText(payslip) {
  if (payslip.is_generated === true) return FILE_READY_TEXT
  return payslip.generation_error ? FILE_FAILED_TEXT : FILE_MISSING_TEXT
}

function buildRunPayslipRow(payslip) {
  return {
    key: `${ROW_KEY_PREFIX}${payslip.line_id}`,
    lineId: payslip.line_id,
    payslipId: payslip.payslip_id ?? null,
    employeeName: formatEmployeeName(payslip.employee),
    employeeNo: payslip.employee?.employee_no ?? '',
    departmentText: payslip.employee?.department?.name ?? '',
    netText: formatLedgerAmount(payslip.net_pay),
    fileText: readFileText(payslip),
    statusChip: getPayslipStatusChip(payslip.delivery_status),
    statusReasonText: payslip.delivery_reason ?? '',
    sentText: formatManilaTimestamp(payslip.sent_at),
    fileName: payslip.file_name ?? '',
    canDownload: payslip.can_download === true,
    canResend: payslip.can_resend === true,
  }
}

export function buildRunPayslipRows(payslips) {
  if (!Array.isArray(payslips)) return []
  return payslips.map(buildRunPayslipRow)
}

function buildEmployeePayslipRow(payslip) {
  return {
    key: `${ROW_KEY_PREFIX}${payslip.line_id}`,
    payslipId: payslip.id,
    runText: formatRunNumber(payslip.payroll_run),
    periodText: formatRunPeriod(payslip.payroll_run),
    payDateText: formatDisplayDate(payslip.payroll_run?.pay_date),
    netText: formatLedgerAmount(payslip.net_pay),
    statusChip: getPayslipStatusChip(payslip.delivery_status),
    fileName: payslip.file_name ?? '',
    canDownload: payslip.can_download === true,
  }
}

export function buildEmployeePayslipRows(payslips) {
  if (!Array.isArray(payslips)) return []
  return payslips.map(buildEmployeePayslipRow)
}

export function countPayslipStatuses(payslips) {
  const payslipCounts = { notSentCount: 0, failedCount: 0, waitingCount: 0, missingCount: 0, queuedCount: 0, skippedCount: 0 }
  if (!Array.isArray(payslips)) return payslipCounts
  for (const payslip of payslips) {
    if (payslip.is_generated !== true) payslipCounts.missingCount += 1
    else if (payslip.delivery_status === PAYSLIP_STATUS_NOT_SENT) payslipCounts.notSentCount += 1
    else if (payslip.delivery_status === PAYSLIP_STATUS_FAILED) payslipCounts.failedCount += 1
    if (payslip.delivery_status === PAYSLIP_STATUS_QUEUED) payslipCounts.queuedCount += 1
    if (payslip.delivery_status === PAYSLIP_STATUS_SKIPPED) payslipCounts.skippedCount += 1
  }
  payslipCounts.waitingCount = payslipCounts.notSentCount + payslipCounts.failedCount
  return payslipCounts
}

export function readPayslipPanelActions(run, payslipCounts) {
  const canEmailRun = run?.can_email_payslips === true
  return {
    canDownloadAll: run?.can_download_payslips === true,
    canGenerate: run?.can_generate_payslips === true,
    canEmail: canEmailRun && payslipCounts.waitingCount > 0,
    canResendFailed: canEmailRun && payslipCounts.failedCount > 0,
  }
}

function buildCountPartsText(payslipCounts) {
  const countParts = []
  if (payslipCounts.notSentCount > 0) countParts.push(`${payslipCounts.notSentCount} not sent`)
  if (payslipCounts.failedCount > 0) countParts.push(`${payslipCounts.failedCount} failed`)
  return countParts.length === 0 ? '' : ` (${countParts.join(', ')})`
}

export function buildEmailPayslipsMessage(run, payslipCounts) {
  const employeesText = pluralizeEmployeeCount(payslipCounts.waitingCount)
  const countPartsText = buildCountPartsText(payslipCounts)
  return `Email payslips of ${formatRunNumber(run)} to ${employeesText}${countPartsText}? ${PROTECTION_SENTENCE}`
}

export function buildResendFailedMessage(run, payslipCounts) {
  const employeesText = pluralizeEmployeeCount(payslipCounts.failedCount)
  return `Resend payslips of ${formatRunNumber(run)} to ${employeesText} whose email failed? ${PROTECTION_SENTENCE}`
}

export function readEmailConfirmTitle(emailScope) {
  return emailScope === EMAIL_SCOPE_FAILED ? 'Resend failed' : 'Email payslips'
}

function indexPayslipsByLine(payslips) {
  const payslipsByLine = new Map()
  for (const payslip of payslips) payslipsByLine.set(payslip.line_id, payslip)
  return payslipsByLine
}

export function buildEmailQueuedMessage(previousPayslips, responsePayslips) {
  const previousByLine = indexPayslipsByLine(Array.isArray(previousPayslips) ? previousPayslips : [])
  let queuedCount = 0
  let skippedCount = 0
  for (const payslip of Array.isArray(responsePayslips) ? responsePayslips : []) {
    const previousPayslip = previousByLine.get(payslip.line_id)
    if (payslip.attempt_count > (previousPayslip?.attempt_count ?? 0)) queuedCount += 1
    if (payslip.delivery_status === PAYSLIP_STATUS_SKIPPED && previousPayslip?.delivery_status !== PAYSLIP_STATUS_SKIPPED) {
      skippedCount += 1
    }
  }
  const queuedText = queuedCount === 1 ? '1 payslip email queued.' : `${queuedCount} payslip emails queued.`
  return skippedCount > 0 ? `${queuedText} ${skippedCount} skipped.` : queuedText
}

export function buildMissingPayslipNote(payslipCounts) {
  if (payslipCounts.missingCount === 0) return ''
  const subjectText = payslipCounts.missingCount === 1 ? '1 payslip is' : `${payslipCounts.missingCount} payslips are`
  return subjectText + MISSING_NOTE_SUFFIX
}

export function buildPayslipFileName(payslipRow) {
  const fileName = typeof payslipRow?.fileName === 'string' ? payslipRow.fileName.trim() : ''
  return fileName === '' ? `${PAYSLIP_FILE_PREFIX}${payslipRow?.payslipId}${PDF_SUFFIX}` : fileName
}

export function buildRunPayslipsFileName(run) {
  return `${RUN_PAYSLIPS_FILE_PREFIX}${formatRunNumber(run)}${PDF_SUFFIX}`
}
