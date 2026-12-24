import { buildCsvFileName } from '@/utils/csvExport.js'
import {
  buildEmployeeRows,
  buildEmployeesCsv,
  buildScreenColumns,
  buildTotalRow,
  freezeColumns,
  hasEmployeeRows,
} from '@/utils/governmentReportDisplay.js'
import { buildRemittanceParams } from '@/utils/remittanceDueDisplay.js'

// mirrors the be loan-remittance `agency` filter ('' = both agencies)
export const LOAN_AGENCY_OPTIONS = freezeColumns([
  { value: '', label: 'SSS and Pag-IBIG' },
  { value: 'sss', label: 'SSS' },
  { value: 'pagibig', label: 'Pag-IBIG' },
])

// agency layout: change a column here and the screen rows and the CSV follow
export const LOAN_REMITTANCE_COLUMNS = freezeColumns([
  { key: 'agency', label: 'Agency' },
  { key: 'agency_number', label: 'ID Number', isId: true },
  { key: 'last_name', label: 'Last Name' },
  { key: 'first_name', label: 'First Name' },
  { key: 'middle_name', label: 'Middle Name' },
  { key: 'loan_id', label: 'Loan ID' },
  { key: 'loan_start_date', label: 'Loan Date', isDate: true },
  { key: 'principal', label: 'Loan Amount', isAmount: true },
  { key: 'balance', label: 'Balance', isAmount: true },
  { key: 'amount', label: 'Amount Deducted', isAmount: true },
])

export const LOAN_REMITTANCE_SCREEN_COLUMNS = buildScreenColumns(LOAN_REMITTANCE_COLUMNS)

const CSV_FILE_SLUG = 'loan-remittance'
const AMOUNT_KEY = 'amount'
const FILTERABLE_AGENCIES = Object.freeze(['sss', 'pagibig'])
const TOTAL_ROW_SPECS = Object.freeze([
  { key: 'total-sss', label: 'SSS total', totalKey: 'sss' },
  { key: 'total-pagibig', label: 'Pag-IBIG total', totalKey: 'pagibig' },
  { key: 'total', label: 'Total', totalKey: 'total' },
])

function findAgencyLabel(agencyCode) {
  return LOAN_AGENCY_OPTIONS.find((agencyOption) => agencyOption.value === agencyCode)?.label ?? agencyCode
}

function flattenLoanRow(loanRow) {
  return {
    employee: loanRow.employee,
    rowKey: `loan-${loanRow.loan?.id}`,
    agency: findAgencyLabel(loanRow.agency),
    agency_number: loanRow.agency_number,
    loan_id: loanRow.loan?.id,
    loan_start_date: loanRow.loan?.start_date,
    principal: loanRow.loan?.principal,
    balance: loanRow.loan?.balance,
    amount: loanRow.amount,
  }
}

function listFlatLoanRows(report) {
  return hasEmployeeRows(report) ? report.employees.map(flattenLoanRow) : null
}

export function buildLoanRemittanceParams(loanFilters) {
  const remittanceParams = buildRemittanceParams(loanFilters)
  if (remittanceParams === null) return null
  const isFiltered = FILTERABLE_AGENCIES.includes(loanFilters.agency)
  return isFiltered ? { ...remittanceParams, agency: loanFilters.agency } : remittanceParams
}

function buildLoanTotalRow(report, totalSpec) {
  const totalAmount = report.totals?.[totalSpec.totalKey]
  return buildTotalRow(LOAN_REMITTANCE_COLUMNS, { key: totalSpec.key, label: totalSpec.label, amounts: { [AMOUNT_KEY]: totalAmount } })
}

export function buildLoanRemittanceRows(report) {
  if (report === null || typeof report !== 'object') return []
  const employeeRows = buildEmployeeRows(LOAN_REMITTANCE_COLUMNS, listFlatLoanRows(report) ?? [])
  return [...employeeRows, ...TOTAL_ROW_SPECS.map((totalSpec) => buildLoanTotalRow(report, totalSpec))]
}

export function buildLoanRemittanceCsv(report) {
  return buildEmployeesCsv(LOAN_REMITTANCE_COLUMNS, listFlatLoanRows(report))
}

export function buildLoanRemittanceCsvFileName(report) {
  const agencySlug = FILTERABLE_AGENCIES.includes(report?.agency) ? `${CSV_FILE_SLUG}-${report.agency}` : CSV_FILE_SLUG
  return buildCsvFileName(agencySlug, report?.month ?? '')
}
