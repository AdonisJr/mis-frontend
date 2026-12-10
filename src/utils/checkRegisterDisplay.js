import { DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { CSV_LINE_BREAK, buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import {
  VOUCHER_METHOD_OPTIONS,
  VOUCHER_STATUS_VOIDED,
  getVoucherMethodLabel,
  getVoucherStatusChip,
} from '@/utils/disbursementVoucherDisplay.js'
import { formatAccountLabel } from '@/utils/journalEntryDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { buildPrintItem, createReportRange, findReportRangeError } from '@/utils/reportDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

export const CHECK_REGISTER_COLUMNS = Object.freeze(
  [
    { key: 'release_date', label: 'Released' },
    { key: 'voucher_number', label: 'DV no.' },
    { key: 'payee', label: 'Payee' },
    { key: 'reference', label: 'Check no. / bank ref.' },
    { key: 'particulars', label: 'Particulars' },
    { key: 'gross_amount', label: 'Gross' },
    { key: 'withholding_tax_amount', label: 'Withholding' },
    { key: 'net_amount', label: 'Net' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export const CHECK_REGISTER_TOTAL_COLUMNS = Object.freeze(
  [
    { key: 'source_account', label: 'Source account' },
    { key: 'voucher_count', label: 'Vouchers' },
    { key: 'gross_amount', label: 'Gross' },
    { key: 'withholding_tax_amount', label: 'Withholding' },
    { key: 'net_amount', label: 'Net' },
  ].map((column) => Object.freeze(column)),
)

export const CHECK_REGISTER_CSV_COLUMNS = Object.freeze(
  [
    { key: 'releaseDate', label: 'Released' },
    { key: 'voucherNumber', label: 'DV no.' },
    { key: 'payee', label: 'Payee' },
    { key: 'reference', label: 'Check no. / bank ref.' },
    { key: 'particulars', label: 'Particulars' },
    { key: 'gross', label: 'Gross' },
    { key: 'withholding', label: 'Withholding' },
    { key: 'net', label: 'Net' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export const CHECK_REGISTER_TOTAL_CSV_COLUMNS = Object.freeze(
  [
    { key: 'sourceAccount', label: 'Source account' },
    { key: 'voucherCount', label: 'Vouchers' },
    { key: 'gross', label: 'Gross' },
    { key: 'withholding', label: 'Withholding' },
    { key: 'net', label: 'Net' },
  ].map((column) => Object.freeze(column)),
)

export const VOIDED_ROW_CLASS = 'line-through text-ink-muted'
const GRAND_TOTAL_LABEL = 'Total'
export const GRAND_TOTAL_KEY = 'grand-total'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function createCheckRegisterFilters(todayIso) {
  return { ...createReportRange(todayIso), sourceAccountId: '', paymentMethod: '' }
}

export function buildCheckRegisterParams(checkRegisterFilters) {
  if (findReportRangeError(checkRegisterFilters) !== '') return null
  const checkRegisterParams = { from: checkRegisterFilters.from, to: checkRegisterFilters.to }
  const sourceAccountId = toRecordId(checkRegisterFilters.sourceAccountId)
  const methodFilter = pickOptionValue(VOUCHER_METHOD_OPTIONS, checkRegisterFilters.paymentMethod)
  if (sourceAccountId !== null) checkRegisterParams.source_account_id = sourceAccountId
  if (methodFilter !== '') checkRegisterParams.payment_method = methodFilter
  return checkRegisterParams
}

function pickReference(registerRow) {
  return registerRow.check_number || registerRow.bank_reference || ''
}

function buildRegisterRow(registerRow) {
  return {
    key: registerRow.id,
    voucherId: registerRow.id,
    dateText: formatDisplayDate(registerRow.release_date),
    numberText: registerRow.voucher_number ?? NO_VALUE_LABEL,
    payeeName: registerRow.payee?.name ?? NO_VALUE_LABEL,
    referenceText: pickReference(registerRow) || NO_VALUE_LABEL,
    particulars: registerRow.particulars,
    grossText: formatPeso(registerRow.gross_amount),
    withholdingText: formatPeso(registerRow.withholding_tax_amount),
    netText: formatPeso(registerRow.net_amount),
    statusChip: getVoucherStatusChip(registerRow.status),
    textClass: registerRow.status === VOUCHER_STATUS_VOIDED ? VOIDED_ROW_CLASS : '',
  }
}

export function buildCheckRegisterRows(checkRegister) {
  if (!isRecordObject(checkRegister) || !Array.isArray(checkRegister.rows)) return []
  return checkRegister.rows.map(buildRegisterRow)
}

function buildTotalRow(totalEntry, sourceText) {
  return {
    key: sourceText === GRAND_TOTAL_LABEL ? GRAND_TOTAL_KEY : String(totalEntry.source_account?.id),
    sourceText,
    countText: String(totalEntry.voucher_count ?? 0),
    grossText: formatPeso(totalEntry.gross_amount),
    withholdingText: formatPeso(totalEntry.withholding_tax_amount),
    netText: formatPeso(totalEntry.net_amount),
  }
}

export function buildCheckRegisterTotalRows(checkRegister) {
  const sourceTotals = checkRegister?.totals_by_source_account
  if (!Array.isArray(sourceTotals) || sourceTotals.length === 0) return []
  const sourceRows = sourceTotals.map((sourceTotal) => buildTotalRow(sourceTotal, formatAccountLabel(sourceTotal.source_account)))
  return [...sourceRows, buildTotalRow(checkRegister.totals ?? {}, GRAND_TOTAL_LABEL)]
}

function findSourceAccountText(sourceAccounts, sourceAccountId) {
  const sourceAccount = (sourceAccounts ?? []).find((account) => String(account.id) === String(sourceAccountId))
  return sourceAccount ? formatAccountLabel(sourceAccount) : ''
}

export function buildCheckRegisterPrintItems(checkRegisterFilters, sourceAccounts) {
  const methodText = checkRegisterFilters.paymentMethod ? getVoucherMethodLabel(checkRegisterFilters.paymentMethod) : ''
  return [
    buildPrintItem('From', formatDisplayDate(checkRegisterFilters.from)),
    buildPrintItem('To', formatDisplayDate(checkRegisterFilters.to)),
    buildPrintItem('Source account', findSourceAccountText(sourceAccounts, checkRegisterFilters.sourceAccountId)),
    buildPrintItem('Method', methodText),
  ]
}

export function buildVoucherDetailLink(registerRow) {
  return { name: DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME, params: { voucherId: String(registerRow.voucherId) } }
}

function buildCsvRow(registerRow) {
  return {
    releaseDate: registerRow.release_date,
    voucherNumber: registerRow.voucher_number,
    payee: registerRow.payee?.name,
    reference: pickReference(registerRow),
    particulars: registerRow.particulars,
    gross: formatCsvAmount(registerRow.gross_amount),
    withholding: formatCsvAmount(registerRow.withholding_tax_amount),
    net: formatCsvAmount(registerRow.net_amount),
    status: getVoucherStatusChip(registerRow.status)?.label ?? registerRow.status,
  }
}

function buildCsvTotalRow(totalEntry, sourceText) {
  return {
    sourceAccount: sourceText,
    voucherCount: totalEntry.voucher_count,
    gross: formatCsvAmount(totalEntry.gross_amount),
    withholding: formatCsvAmount(totalEntry.withholding_tax_amount),
    net: formatCsvAmount(totalEntry.net_amount),
  }
}

function buildTotalsCsvRows(checkRegister) {
  const sourceTotals = Array.isArray(checkRegister?.totals_by_source_account) ? checkRegister.totals_by_source_account : []
  if (sourceTotals.length === 0) return []
  const sourceRows = sourceTotals.map((sourceTotal) => buildCsvTotalRow(sourceTotal, formatAccountLabel(sourceTotal.source_account)))
  return [...sourceRows, buildCsvTotalRow(checkRegister.totals ?? {}, GRAND_TOTAL_LABEL)]
}

export function buildCheckRegisterCsv(checkRegister) {
  const registerRows = isRecordObject(checkRegister) && Array.isArray(checkRegister.rows) ? checkRegister.rows : []
  const rowsCsv = buildCsvText(CHECK_REGISTER_CSV_COLUMNS, registerRows.map(buildCsvRow))
  const totalsCsv = buildCsvText(CHECK_REGISTER_TOTAL_CSV_COLUMNS, buildTotalsCsvRows(checkRegister))
  return `${rowsCsv}${CSV_LINE_BREAK}${CSV_LINE_BREAK}${totalsCsv}`
}
