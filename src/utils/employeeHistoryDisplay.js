import { formatCurrentRate } from '@/utils/hrEmployeeDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'

// mirrors the backend EmployeeAuditLog::ACTIONS
export const AUDIT_ACTION_LABELS = Object.freeze({
  view_sensitive: 'Viewed sensitive data',
  reveal: 'Revealed',
  create: 'Created',
  update: 'Updated',
  rate_change: 'Rate change',
  document_download: 'Downloaded document',
  payroll_view: 'Viewed payroll',
  bank_file_export: 'Bank file export',
  payslip_download: 'Downloaded payslip',
  payslip_email: 'Emailed payslip',
  government_report: 'Government report',
  change_request_filed: 'Change request filed',
  change_request_approved: 'Change request approved',
  change_request_rejected: 'Change request rejected',
  change_request_cancelled: 'Change request cancelled',
})

const FIELD_SEPARATOR = ', '

export function formatAuditLine(auditLog) {
  const actionLabel = AUDIT_ACTION_LABELS[auditLog?.action] ?? auditLog?.action ?? ''
  const changedFields = Array.isArray(auditLog?.changed_fields) ? auditLog.changed_fields.join(FIELD_SEPARATOR) : ''
  const actionText = changedFields === '' ? actionLabel : `${actionLabel} ${changedFields}`
  return `${actionText} by ${auditLog?.actor?.name ?? ''}`
}

export function formatRateChangeLine(rateChange) {
  const rateText = formatCurrentRate({ rate: rateChange?.rate, pay_basis: rateChange?.pay_basis })
  return `${formatDisplayDate(rateChange?.effective_date)}: ${rateText}, ${rateChange?.reason}`
}
