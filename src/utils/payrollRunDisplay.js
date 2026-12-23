import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { formatAccountLabel } from '@/utils/journalEntryDisplay.js'
import { formatCutoffLabel, formatPeriodRange } from '@/utils/payPeriodDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'
import { UNPOSTED_REASON_LABELS, formatUnpostedReason } from '@/utils/unpostedEventsDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be PayrollRun types
export const RUN_TYPE_REGULAR = 'regular'
export const RUN_TYPE_OFF_CYCLE = 'off_cycle'
export const PAYROLL_RUN_TYPE_OPTIONS = freezeEntries([
  { value: RUN_TYPE_REGULAR, label: 'Regular' },
  { value: RUN_TYPE_OFF_CYCLE, label: 'Off-cycle' },
])

// mirrors be PayrollRun::PURPOSES
export const RUN_PURPOSE_THIRTEENTH_MONTH = 'thirteenth_month'
export const RUN_PURPOSE_ANNUALIZATION = 'annualization'
export const RUN_PURPOSE_FINAL_PAY = 'final_pay'
export const PAYROLL_RUN_PURPOSE_OPTIONS = freezeEntries([
  { value: RUN_PURPOSE_THIRTEENTH_MONTH, label: '13th month' },
  { value: RUN_PURPOSE_ANNUALIZATION, label: 'Annualization' },
  { value: RUN_PURPOSE_FINAL_PAY, label: 'Final pay' },
])

// mirrors be PayrollRun statuses
export const RUN_STATUS_DRAFT = 'draft'
export const RUN_STATUS_COMPUTED = 'computed'
export const RUN_STATUS_POSTED = 'posted'
export const RUN_STATUS_PAID = 'paid'
export const PAYROLL_RUN_STATUS_OPTIONS = freezeEntries([
  { value: RUN_STATUS_DRAFT, label: 'Draft' },
  { value: RUN_STATUS_COMPUTED, label: 'Computed' },
  { value: 'approved', label: 'Approved' },
  { value: RUN_STATUS_POSTED, label: 'Posted' },
  { value: RUN_STATUS_PAID, label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
])

export const PAYROLL_PAYMENT_COLUMNS = freezeEntries([
  { key: 'date', label: 'Date' },
  { key: 'scope', label: 'Paid' },
  { key: 'account', label: 'From account' },
  { key: 'reference', label: 'Bank reference' },
  { key: 'amount', label: 'Amount' },
  { key: 'recorded_by', label: 'Recorded by' },
])

export const PAYROLL_RUN_COLUMNS = freezeEntries([
  { key: 'number', label: 'Run no.' },
  { key: 'type', label: 'Type' },
  { key: 'period', label: 'Period' },
  { key: 'pay_date', label: 'Pay date' },
  { key: 'employee_count', label: 'Employees' },
  { key: 'net_pay', label: 'Net pay' },
  { key: 'prepared_by', label: 'Prepared by' },
  { key: 'status', label: 'Status' },
])

const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const RUN_STATUS_CHIPS = Object.freeze({
  draft: Object.freeze({ label: 'Draft', colorClass: NEUTRAL_CHIP_CLASS }),
  computed: Object.freeze({ label: 'Computed', colorClass: 'bg-warning-soft text-warning' }),
  approved: Object.freeze({ label: 'Approved', colorClass: SUCCESS_CHIP_CLASS }),
  posted: Object.freeze({ label: 'Posted', colorClass: SUCCESS_CHIP_CLASS }),
  paid: Object.freeze({ label: 'Paid', colorClass: SUCCESS_CHIP_CLASS }),
  cancelled: Object.freeze({ label: 'Cancelled', colorClass: 'bg-danger-soft text-danger' }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })
const OFF_CYCLE_PERIOD_TEXT = 'Off-cycle'
const AUDIT_SEPARATOR = ' · '
const AS_OF_LATE_SUFFIX = 'Later days are paid as scheduled and corrected in the next regular run.'
const NO_ATTENDANCE_NOTE = `No attendance is counted yet. All days are paid as scheduled and corrected in the next regular run.`
const APPROVE_LOCK_SUFFIX = ' Attendance and leave for this pay period are locked.'
const POSTING_STATE_PENDING = 'pending'
const POSTING_NOTICE_PREFIX = 'Not posted to the journal yet: '
const POSTING_NOTICE_SUFFIX = '. Accounting posts it with Post pending on Posting settings once this is fixed.'
const WHOLE_RUN_SCOPE = 'run'
// mirrors be PayrollRun::LOCKING_STATUSES
const PAYSLIP_RUN_STATUSES = Object.freeze(['approved', 'posted', 'paid'])
const BANK_FILE_SUFFIX = 'bank-file.csv'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function pluralizeEmployeeCount(employeeCount) {
  return employeeCount === 1 ? '1 employee' : `${employeeCount} employees`
}

function isComputedOnce(run) {
  return typeof run?.computed_at === 'string'
}

export function getRunStatusChip(status) {
  return RUN_STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

export function formatRunNumber(run) {
  return run?.run_number ?? `Run #${run?.id}`
}

export function formatRunPeriod(run) {
  return run?.pay_period ? formatPeriodRange(run.pay_period) : OFF_CYCLE_PERIOD_TEXT
}

export function getRunTypeLabel(type) {
  return PAYROLL_RUN_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? NO_VALUE_LABEL
}

function formatPurposeText(run) {
  const purposeLabel = PAYROLL_RUN_PURPOSE_OPTIONS.find((option) => option.value === run.purpose)?.label ?? run.purpose
  const isPercentShown = run.purpose === RUN_PURPOSE_THIRTEENTH_MONTH && Number.isInteger(run.thirteenth_month_percent)
  return isPercentShown ? `${purposeLabel} (${run.thirteenth_month_percent}%)` : purposeLabel
}

export function formatRunTypeText(run) {
  const typeLabel = getRunTypeLabel(run?.type)
  if (typeof run?.purpose !== 'string' || run.purpose === '') return typeLabel
  return typeLabel + AUDIT_SEPARATOR + formatPurposeText(run)
}

function buildRunRow(run) {
  const isComputed = isComputedOnce(run)
  return {
    key: `run-${run.id}`,
    id: run.id,
    numberText: formatRunNumber(run),
    typeText: formatRunTypeText(run),
    periodText: formatRunPeriod(run),
    payDateText: formatDisplayDate(run.pay_date),
    employeeCountText: isComputed ? String(run.totals?.employee_count) : NO_VALUE_LABEL,
    netPayText: isComputed ? formatLedgerAmount(run.totals?.net_pay) : NO_VALUE_LABEL,
    preparedByName: run.prepared_by?.name ?? NO_VALUE_LABEL,
    statusChip: getRunStatusChip(run.status),
  }
}

export function buildPayrollRunRows(runs) {
  if (!Array.isArray(runs)) return []
  return runs.map(buildRunRow)
}

function buildInfoItem(label, text) {
  return { key: label, label, text }
}

function buildRegularInfoItems(run) {
  const period = run.pay_period
  return [
    buildInfoItem('Pay schedule', period.pay_schedule_name ?? NO_VALUE_LABEL),
    buildInfoItem('Period', formatPeriodRange(period)),
    buildInfoItem('Cut-off', formatCutoffLabel(period, period.pay_frequency)),
  ]
}

export function buildRunInfoItems(run) {
  if (!isRecordObject(run)) return []
  const isComputed = isComputedOnce(run)
  const payDateItem = buildInfoItem('Pay date', formatDisplayDate(run.pay_date))
  const employeesItem = buildInfoItem('Employees', isComputed ? String(run.totals?.employee_count) : NO_VALUE_LABEL)
  if (!run.pay_period) return [payDateItem, employeesItem]
  const asOfItem = buildInfoItem('Attendance counted to', run.as_of ? formatDisplayDate(run.as_of) : NO_VALUE_LABEL)
  return [...buildRegularInfoItems(run), payDateItem, employeesItem, asOfItem]
}

export function buildAsOfNote(run) {
  if (!isRecordObject(run) || !run.pay_period || !isComputedOnce(run)) return ''
  if (run.as_of === null || run.as_of === undefined) return NO_ATTENDANCE_NOTE
  if (run.as_of >= run.pay_period.end_date) return ''
  return `Attendance is counted to ${formatDisplayDate(run.as_of)}. ${AS_OF_LATE_SUFFIX}`
}

function buildAuditItem(label, person, timestamp) {
  if (!person) return null
  return buildInfoItem(label, person.name + AUDIT_SEPARATOR + formatManilaTimestamp(timestamp))
}

function buildStampItem(label, timestamp) {
  if (typeof timestamp !== 'string' || timestamp === '') return null
  return buildInfoItem(label, formatManilaTimestamp(timestamp))
}

function buildPostingAuditItems(run) {
  return [buildStampItem('Posted', run.posted_at), buildStampItem('Paid', run.paid_at)].filter((stampItem) => stampItem !== null)
}

export function buildRunAuditItems(run) {
  if (!isRecordObject(run)) return []
  const auditItems = [
    buildAuditItem('Prepared', run.prepared_by, run.created_at),
    buildAuditItem('Computed', run.computed_by, run.computed_at),
    buildAuditItem('Approved', run.approved_by, run.approved_at),
    buildAuditItem('Cancelled', run.cancelled_by, run.cancelled_at),
  ].filter((auditItem) => auditItem !== null)
  if (run.cancel_reason) auditItems.push(buildInfoItem('Cancel reason', run.cancel_reason))
  return [...auditItems, ...buildPostingAuditItems(run)]
}

export function readRunActions(run) {
  return {
    canRecompute: run?.can_recompute === true,
    canEdit: run?.can_edit === true,
    canApprove: run?.can_approve === true,
    canCancel: run?.can_cancel === true,
    canRecordPayment: run?.can_record_payment === true,
    canDownloadBankFile: run?.can_download_bank_file === true,
    canEmailPayslips: run?.can_email_payslips === true,
    canDownloadPayslips: run?.can_download_payslips === true,
    canGeneratePayslips: run?.can_generate_payslips === true,
    hasPayslips: PAYSLIP_RUN_STATUSES.includes(run?.status),
  }
}

export function buildApproveRunMessage(run) {
  const employeeCount = Number(run?.totals?.employee_count ?? 0)
  const netText = formatLedgerAmount(run?.totals?.net_pay)
  const baseMessage = `Approve ${formatRunNumber(run)} for ${netText} net (${pluralizeEmployeeCount(employeeCount)})? A PR number is assigned and the run can no longer be changed.`
  return run?.type === RUN_TYPE_REGULAR ? baseMessage + APPROVE_LOCK_SUFFIX : baseMessage
}

export function buildPostingNotice(run) {
  if (run?.posting?.state !== POSTING_STATE_PENDING) return ''
  const reasonText =
    formatUnpostedReason({ reason: run.posting.reason, reason_message: run.posting.reason_message, date: run.pay_date }) ||
    UNPOSTED_REASON_LABELS.not_posted
  return POSTING_NOTICE_PREFIX + reasonText + POSTING_NOTICE_SUFFIX
}

function buildScopeText(payment) {
  const countText = pluralizeEmployeeCount(Number(payment.line_count ?? 0))
  return payment.scope === WHOLE_RUN_SCOPE ? `Whole run · ${countText}` : countText
}

export function buildPaymentRows(payments) {
  if (!Array.isArray(payments)) return []
  return payments.map((payment) => ({
    key: `payment-${payment.id}`,
    dateText: formatDisplayDate(payment.payment_date),
    scopeText: buildScopeText(payment),
    accountText: formatAccountLabel(payment.bank_account),
    referenceText: payment.bank_reference ?? NO_VALUE_LABEL,
    amountText: formatLedgerAmount(payment.amount),
    recordedByName: payment.recorded_by?.name ?? NO_VALUE_LABEL,
  }))
}

export function buildBankFileName(run) {
  return `${formatRunNumber(run)}-${BANK_FILE_SUFFIX}`
}
