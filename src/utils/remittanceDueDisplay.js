import { buildCsvFileName, buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { MONTH_NAMES, findYearError } from '@/utils/accountingPeriodDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { buildPrintItem } from '@/utils/reportDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be DisbursementVoucherLine::REMITTANCE_AGENCY_LABELS
export const REMITTANCE_AGENCY_OPTIONS = freezeEntries([
  { value: 'sss', label: 'SSS' },
  { value: 'philhealth', label: 'PhilHealth' },
  { value: 'pagibig', label: 'Pag-IBIG' },
  { value: 'bir', label: 'BIR withholding tax' },
  { value: 'loans', label: 'SSS and Pag-IBIG loans' },
])

export const REMITTANCE_DUE_COLUMNS = freezeEntries([
  { key: 'agency', label: 'Agency' },
  { key: 'owed', label: 'Owed' },
  { key: 'paid', label: 'Paid by vouchers' },
  { key: 'due', label: 'Due' },
])

export const REMITTANCE_MONTH_OPTIONS = freezeEntries(
  MONTH_NAMES.map((monthName, monthIndex) => ({ value: String(monthIndex + 1), label: monthName })),
)

export const REMITTANCE_TOTAL_KEY = 'total'

const TOTAL_LABEL = 'Total'
const CSV_FILE_SLUG = 'remittance-due'
const MONTH_TEXT_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-\d{2}$/
const MONTH_MIN = 1
const MONTH_MAX = 12
const TAG_SEPARATOR = ' · '
const TAG_PREFIX = 'Remits '

function findAgencyLabel(agencyCode) {
  return REMITTANCE_AGENCY_OPTIONS.find((agencyOption) => agencyOption.value === agencyCode)?.label ?? agencyCode
}

export function createRemittanceFilters(todayIso) {
  const dateMatch = ISO_DATE_PATTERN.exec(todayIso)
  if (dateMatch === null) return { year: '', month: '' }
  return { year: dateMatch[1], month: String(Number(dateMatch[2])) }
}

export function buildRemittanceParams(remittanceFilters) {
  const monthNumber = Number(remittanceFilters?.month)
  const isMonthValid = Number.isInteger(monthNumber) && monthNumber >= MONTH_MIN && monthNumber <= MONTH_MAX
  if (!isMonthValid || findYearError(remittanceFilters?.year ?? '') !== '') return null
  return { year: Number(remittanceFilters.year), month: monthNumber }
}

export function formatRemittanceMonth(monthText) {
  const monthMatch = MONTH_TEXT_PATTERN.exec(monthText ?? '')
  if (monthMatch === null) return ''
  return `${MONTH_NAMES[Number(monthMatch[2]) - 1]} ${monthMatch[1]}`
}

function buildAmountCells(amountSource) {
  return {
    owedText: formatLedgerAmount(amountSource?.owed),
    paidText: formatLedgerAmount(amountSource?.paid),
    dueText: formatLedgerAmount(amountSource?.due),
  }
}

export function buildRemittanceRows(remittanceDue) {
  if (remittanceDue === null || typeof remittanceDue !== 'object') return []
  const agencyRows = (Array.isArray(remittanceDue.rows) ? remittanceDue.rows : []).map((agencyRow) => ({
    key: agencyRow.agency,
    agencyText: agencyRow.label,
    ...buildAmountCells(agencyRow),
    isTotal: false,
  }))
  const totalRow = { key: REMITTANCE_TOTAL_KEY, agencyText: TOTAL_LABEL, ...buildAmountCells(remittanceDue.totals), isTotal: true }
  return [...agencyRows, totalRow]
}

export function buildRemittanceNote(remittanceDue) {
  if (remittanceDue === null || typeof remittanceDue !== 'object' || remittanceDue.run_count !== 0) return ''
  return `No posted payroll in ${formatRemittanceMonth(remittanceDue.month)}.`
}

function buildCsvRow(agencyLabel, amountSource) {
  return {
    agency: agencyLabel,
    owed: formatCsvAmount(amountSource?.owed),
    paid: formatCsvAmount(amountSource?.paid),
    due: formatCsvAmount(amountSource?.due),
  }
}

export function buildRemittanceCsv(remittanceDue) {
  const agencyRows = Array.isArray(remittanceDue?.rows) ? remittanceDue.rows : []
  const csvRows = [...agencyRows.map((agencyRow) => buildCsvRow(agencyRow.label, agencyRow)), buildCsvRow(TOTAL_LABEL, remittanceDue?.totals)]
  return buildCsvText(REMITTANCE_DUE_COLUMNS, csvRows)
}

export function buildRemittanceCsvFileName(remittanceDue) {
  return buildCsvFileName(CSV_FILE_SLUG, remittanceDue?.month ?? '')
}

export function buildRemittancePrintItems(remittanceDue) {
  if (remittanceDue === null || typeof remittanceDue !== 'object') return []
  return [
    buildPrintItem('Month', formatRemittanceMonth(remittanceDue.month)),
    buildPrintItem('Payroll runs', String(remittanceDue.run_count ?? '')),
  ]
}

export function formatRemittanceTag(voucherLine) {
  const agencyCode = voucherLine?.remittance_agency
  if (typeof agencyCode !== 'string' || agencyCode === '') return ''
  const monthText = voucherLine.remittance_month ?? ''
  const monthLabel = formatRemittanceMonth(monthText) || monthText
  return TAG_PREFIX + [findAgencyLabel(agencyCode), monthLabel].filter((tagPart) => tagPart !== '').join(TAG_SEPARATOR)
}
