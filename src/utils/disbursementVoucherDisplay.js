import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatAccountLabel } from '@/utils/journalEntryDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { formatRemittanceTag } from '@/utils/remittanceDueDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

// mirrors DisbursementVoucher statuses / methods
export const VOUCHER_STATUS_DRAFT = 'draft'
export const VOUCHER_STATUS_APPROVED = 'approved'
export const VOUCHER_STATUS_RELEASED = 'released'
export const VOUCHER_STATUS_CANCELLED = 'cancelled'
export const VOUCHER_STATUS_VOIDED = 'voided'
export const VOUCHER_METHOD_CHECK = 'check'
export const VOUCHER_METHOD_BANK_TRANSFER = 'bank_transfer'
export const VOUCHER_METHOD_CASH = 'cash'

export const VOUCHER_STATUS_CHIPS = Object.freeze({
  [VOUCHER_STATUS_DRAFT]: Object.freeze({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' }),
  [VOUCHER_STATUS_APPROVED]: Object.freeze({ label: 'Approved', colorClass: 'bg-warning-soft text-warning' }),
  [VOUCHER_STATUS_RELEASED]: Object.freeze({ label: 'Released', colorClass: 'bg-success-soft text-success' }),
  [VOUCHER_STATUS_CANCELLED]: Object.freeze({ label: 'Cancelled', colorClass: 'bg-neutral-soft text-neutral' }),
  [VOUCHER_STATUS_VOIDED]: Object.freeze({ label: 'Voided', colorClass: 'bg-danger-soft text-danger' }),
})

export const VOUCHER_STATUS_OPTIONS = Object.freeze(
  Object.entries(VOUCHER_STATUS_CHIPS).map(([value, chip]) => Object.freeze({ value, label: chip.label })),
)

export const VOUCHER_METHOD_OPTIONS = Object.freeze(
  [
    { value: VOUCHER_METHOD_CHECK, label: 'Check' },
    { value: VOUCHER_METHOD_BANK_TRANSFER, label: 'Bank transfer' },
    { value: VOUCHER_METHOD_CASH, label: 'Cash' },
  ].map((methodOption) => Object.freeze(methodOption)),
)

export const DISBURSEMENT_VOUCHER_COLUMNS = Object.freeze(
  [
    { key: 'voucher_number', label: 'DV no.' },
    { key: 'voucher_date', label: 'Date' },
    { key: 'payee', label: 'Payee' },
    { key: 'payment_method', label: 'Method' },
    { key: 'gross_amount', label: 'Gross' },
    { key: 'withholding_tax_amount', label: 'Withholding' },
    { key: 'net_amount', label: 'Net' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export const VOUCHER_LINE_COLUMNS = Object.freeze(
  [
    { key: 'account', label: 'Account' },
    { key: 'description', label: 'Description' },
    { key: 'amount', label: 'Amount' },
  ].map((column) => Object.freeze(column)),
)

function pickOwnValue(catalog, key) {
  if (typeof key !== 'string') return null
  return Object.hasOwn(catalog, key) ? catalog[key] : null
}

export function getVoucherStatusChip(status) {
  return pickOwnValue(VOUCHER_STATUS_CHIPS, status)
}

export function getVoucherMethodLabel(method) {
  const methodOption = VOUCHER_METHOD_OPTIONS.find((option) => option.value === method)
  return methodOption?.label ?? NO_VALUE_LABEL
}

export function formatVoucherNumber(voucher) {
  const voucherNumber = voucher?.voucher_number
  if (typeof voucherNumber === 'string' && voucherNumber !== '') return voucherNumber
  return `Draft #${voucher?.id}`
}

function buildVoucherRow(voucherRow) {
  return {
    key: voucherRow.id,
    voucherId: voucherRow.id,
    numberText: formatVoucherNumber(voucherRow),
    dateText: formatDisplayDate(voucherRow.voucher_date),
    payeeName: voucherRow.payee?.name ?? NO_VALUE_LABEL,
    methodText: getVoucherMethodLabel(voucherRow.payment_method),
    grossText: formatPeso(voucherRow.gross_amount),
    withholdingText: formatPeso(voucherRow.withholding_tax_amount),
    netText: formatPeso(voucherRow.net_amount),
    statusChip: getVoucherStatusChip(voucherRow.status),
  }
}

export function buildVoucherRows(voucherRows) {
  if (!Array.isArray(voucherRows)) return []
  return voucherRows.map(buildVoucherRow)
}

export function buildVoucherLineRows(voucher) {
  const voucherLines = Array.isArray(voucher?.lines) ? voucher.lines : []
  return voucherLines.map((voucherLine) => ({
    key: voucherLine.id,
    accountText: formatAccountLabel(voucherLine.account),
    descriptionText: voucherLine.description || NO_VALUE_LABEL,
    amountText: formatPeso(voucherLine.amount),
    remittanceText: formatRemittanceTag(voucherLine),
  }))
}

export function buildVoucherTotalItems(voucher) {
  const atcText = voucher?.atc_code ? ` (ATC ${voucher.atc_code})` : ''
  return [
    { key: 'gross', label: 'Gross', text: formatPeso(voucher?.gross_amount) },
    { key: 'withholding', label: `Withholding${atcText}`, text: formatPeso(voucher?.withholding_tax_amount) },
    { key: 'net', label: 'Net', text: formatPeso(voucher?.net_amount) },
  ]
}

function buildMethodItems(voucher) {
  if (voucher.payment_method === VOUCHER_METHOD_CHECK) {
    return [
      { key: 'check_number', label: 'Check no.', text: voucher.check_number || NO_VALUE_LABEL },
      { key: 'check_date', label: 'Check date', text: voucher.check_date ? formatDisplayDate(voucher.check_date) : NO_VALUE_LABEL },
    ]
  }
  if (voucher.payment_method === VOUCHER_METHOD_BANK_TRANSFER) {
    return [{ key: 'bank_reference', label: 'Bank reference', text: voucher.bank_reference || NO_VALUE_LABEL }]
  }
  return []
}

export function buildPaymentDetailItems(voucher) {
  if (voucher === null || typeof voucher !== 'object') return []
  const releaseText = voucher.release_date ? formatDisplayDate(voucher.release_date) : NO_VALUE_LABEL
  return [
    { key: 'method', label: 'Method', text: getVoucherMethodLabel(voucher.payment_method) },
    { key: 'source', label: 'Source account', text: formatAccountLabel(voucher.source_account) || NO_VALUE_LABEL },
    ...buildMethodItems(voucher),
    { key: 'release_date', label: 'Release date', text: releaseText },
  ]
}

const AUDIT_STEPS = Object.freeze([
  { key: 'prepared', label: 'Prepared by', userKey: 'prepared_by', dateKey: 'created_at' },
  { key: 'approved', label: 'Approved by', userKey: 'approved_by', dateKey: 'approved_at' },
  { key: 'released', label: 'Released by', userKey: 'released_by', dateKey: 'released_at' },
  { key: 'cancelled', label: 'Cancelled by', userKey: 'cancelled_by', dateKey: 'cancelled_at' },
  { key: 'voided', label: 'Voided by', userKey: 'voided_by', dateKey: 'voided_at' },
])
const DATE_TEXT_LENGTH = 10
const AUDIT_NAME_DATE_SEPARATOR = ' · '

function buildAuditText(userSummary, timestamp) {
  const dateText = typeof timestamp === 'string' ? formatDisplayDate(timestamp.slice(0, DATE_TEXT_LENGTH)) : ''
  return [userSummary.name, dateText].filter((part) => part !== '').join(AUDIT_NAME_DATE_SEPARATOR)
}

export function buildAuditItems(voucher) {
  if (voucher === null || typeof voucher !== 'object') return []
  const auditItems = AUDIT_STEPS.filter((step) => voucher[step.userKey]).map((step) => ({
    key: step.key,
    label: step.label,
    text: buildAuditText(voucher[step.userKey], voucher[step.dateKey]),
  }))
  if (voucher.void_reason) auditItems.push({ key: 'void_reason', label: 'Void reason', text: voucher.void_reason })
  return auditItems
}

export function readVoucherActions(voucher) {
  return {
    canEdit: voucher?.can_edit === true,
    canApprove: voucher?.can_approve === true,
    canRelease: voucher?.can_release === true,
    canCancel: voucher?.can_cancel === true,
    canVoid: voucher?.can_void === true,
  }
}

export function buildApproveConfirmText(voucher) {
  const netText = formatPeso(voucher?.net_amount)
  return `Approve ${formatVoucherNumber(voucher)} for ${netText}? A DV number is assigned and the voucher can no longer be edited.`
}

export function buildCancelConfirmText(voucher) {
  return `Cancel ${formatVoucherNumber(voucher)}? A cancelled voucher cannot be reopened.`
}

export function buildVoidPromptText(voucher) {
  return `Void ${formatVoucherNumber(voucher)}? Its journal entry is reversed on today's date.`
}

export function buildVoucherSignatures(voucher) {
  return {
    preparedName: voucher?.prepared_by?.name ?? '',
    approvedName: voucher?.approved_by?.name ?? '',
  }
}
