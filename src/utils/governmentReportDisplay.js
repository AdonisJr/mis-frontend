import { buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { findYearError } from '@/utils/accountingPeriodDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { stripIdSeparators } from '@/utils/governmentIdForm.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { SEPARATED_STATUS, formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { TIE_OUT_CHIPS } from '@/utils/arAgingDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const EMPLOYEE_ROWS_HIDDEN_NOTE = 'Employee rows and ID numbers are shown to HR only. Totals and the tie-out are below.'
export const AUDIT_NOTE = 'Opening this report is logged in the history of each employee it lists.'
export const EMPLOYER_INCOMPLETE_NOTE =
  'The employer profile is incomplete, so employer details are blank. An admin completes it under Government reports → Employer profile.'
export const TIE_OUT_NOT_MAPPED_MESSAGE = 'A payroll account is not mapped, so its ledger total cannot be compared.'
export const TOTAL_LABEL = 'Total'

// mirrors the be Employee::EMPLOYMENT_STATUSES the filing pickers load (the list endpoint defaults to active + on leave)
export const FILING_EMPLOYEE_STATUSES = Object.freeze(['active', 'on_leave', SEPARATED_STATUS])

// agency employer-number fields on the be employer profile
export const EMPLOYER_AGENCY_FIELDS = Object.freeze({
  sss: Object.freeze({ label: 'SSS employer no.', field: 'sss_employer_no' }),
  philhealth: Object.freeze({ label: 'PhilHealth PEN', field: 'philhealth_pen' }),
  pagibig: Object.freeze({ label: 'Pag-IBIG employer ID', field: 'pagibig_employer_id' }),
  bir: Object.freeze({ label: 'TIN', field: 'tin' }),
})

export function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

export const NAME_COLUMNS = Object.freeze(
  [
    { key: 'last_name', label: 'Last Name' },
    { key: 'first_name', label: 'First Name' },
    { key: 'middle_name', label: 'Middle Name' },
  ].map((column) => Object.freeze(column)),
)

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const NAME_COLUMN_KEYS = NAME_COLUMNS.map((column) => column.key)
const SCREEN_NAME_COLUMN = Object.freeze({ key: 'name', label: 'Employee' })
const EMPLOYER_LABEL = 'Employer'
const ADDRESS_LABEL = 'Address'
const RDO_LABEL = 'RDO'
const TIN_SEPARATOR = '-'
const ACCOUNT_SEPARATOR = ', '

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function toFilledText(fieldValue) {
  return typeof fieldValue === 'string' && fieldValue.trim() !== '' ? fieldValue.trim() : ''
}

export function buildPrintItem(label, text) {
  return { key: label, label, text: text || NO_VALUE_LABEL }
}

export function formatEmployerTin(employer) {
  const tinText = toFilledText(employer?.tin)
  if (tinText === '') return ''
  const branchCode = toFilledText(employer?.branch_code)
  return branchCode === '' ? tinText : `${tinText}${TIN_SEPARATOR}${branchCode}`
}

function buildAddressText(employer) {
  const addressText = toFilledText(employer?.address)
  const zipCode = toFilledText(employer?.zip_code)
  return zipCode === '' ? addressText : `${addressText} ${zipCode}`.trim()
}

export function buildEmployerPrintItems(employer, agencyKey) {
  const agencyField = EMPLOYER_AGENCY_FIELDS[agencyKey]
  const isBir = agencyKey === 'bir'
  const agencyText = isBir ? formatEmployerTin(employer) : toFilledText(employer?.[agencyField?.field])
  const printItems = [
    buildPrintItem(EMPLOYER_LABEL, toFilledText(employer?.registered_name)),
    buildPrintItem(ADDRESS_LABEL, buildAddressText(employer)),
  ]
  if (agencyField !== undefined) printItems.push(buildPrintItem(agencyField.label, agencyText))
  if (isBir) printItems.push(buildPrintItem(RDO_LABEL, toFilledText(employer?.rdo_code)))
  return printItems
}

export function buildEmployerNotice(employer) {
  return employer?.is_complete === true ? '' : EMPLOYER_INCOMPLETE_NOTE
}

export function formatCsvName(nameText) {
  return toFilledText(nameText).toUpperCase()
}

export function buildCsvNameCells(employee) {
  const suffixText = formatCsvName(employee?.suffix)
  const firstName = formatCsvName(employee?.first_name)
  return {
    last_name: formatCsvName(employee?.last_name),
    first_name: suffixText === '' ? firstName : `${firstName} ${suffixText}`,
    middle_name: formatCsvName(employee?.middle_name),
  }
}

export function formatCsvIdNumber(idText) {
  return stripIdSeparators(idText)
}

export function formatCsvDate(isoDate) {
  const dateMatch = ISO_DATE_PATTERN.exec(isoDate ?? '')
  if (dateMatch === null) return ''
  return `${dateMatch[2]}/${dateMatch[3]}/${dateMatch[1]}`
}

export function buildPesoCells(amountKeys, amountSource) {
  const pesoCells = {}
  for (const amountKey of amountKeys) pesoCells[amountKey] = formatLedgerAmount(amountSource?.[amountKey])
  return pesoCells
}

export function buildCsvAmountCells(amountKeys, amountSource) {
  const csvCells = {}
  for (const amountKey of amountKeys) csvCells[amountKey] = formatCsvAmount(amountSource?.[amountKey])
  return csvCells
}

export function hasEmployeeRows(report) {
  return Array.isArray(report?.employees)
}

export function buildScreenColumns(csvColumns) {
  const screenColumns = []
  for (const column of csvColumns) {
    if (column.key === NAME_COLUMN_KEYS[0]) screenColumns.push(SCREEN_NAME_COLUMN)
    if (!NAME_COLUMN_KEYS.includes(column.key)) screenColumns.push(column)
  }
  return Object.freeze(screenColumns)
}

function buildCsvCell(column, sourceRow) {
  const cellValue = sourceRow[column.key]
  if (column.isAmount === true) return formatCsvAmount(cellValue)
  if (column.isId === true) return formatCsvIdNumber(cellValue)
  if (column.isDate === true) return formatCsvDate(cellValue)
  return cellValue ?? ''
}

function buildEmployeeCsvRow(csvColumns, sourceRow) {
  const csvRow = buildCsvNameCells(sourceRow.employee)
  for (const column of csvColumns) {
    if (!NAME_COLUMN_KEYS.includes(column.key)) csvRow[column.key] = buildCsvCell(column, sourceRow)
  }
  return csvRow
}

export function buildEmployeesCsv(csvColumns, sourceRows) {
  if (!Array.isArray(sourceRows)) return ''
  return buildCsvText(
    csvColumns,
    sourceRows.map((sourceRow) => buildEmployeeCsvRow(csvColumns, sourceRow)),
  )
}

function buildScreenCell(column, sourceRow) {
  const cellValue = sourceRow[column.key]
  if (column.isAmount === true) return formatLedgerAmount(cellValue)
  if (column.isDate === true) return cellValue ? formatDisplayDate(cellValue) : NO_VALUE_LABEL
  return cellValue || NO_VALUE_LABEL
}

export function buildEmployeeScreenRow(csvColumns, sourceRow) {
  const screenRow = { name: formatEmployeeName(sourceRow.employee), isTotal: false }
  for (const column of csvColumns) {
    if (!NAME_COLUMN_KEYS.includes(column.key)) screenRow[column.key] = buildScreenCell(column, sourceRow)
  }
  return screenRow
}

export function buildEmployeeRows(csvColumns, sourceRows) {
  if (!Array.isArray(sourceRows)) return []
  return sourceRows.map((sourceRow) => ({
    key: sourceRow.rowKey ?? `employee-${sourceRow.employee.id}`,
    ...buildEmployeeScreenRow(csvColumns, sourceRow),
  }))
}

export function buildTotalRow(csvColumns, totalSpec) {
  const totalRow = { key: totalSpec.key, name: totalSpec.label, isTotal: true }
  for (const column of csvColumns) {
    if (NAME_COLUMN_KEYS.includes(column.key)) continue
    const hasAmount = column.isAmount === true && totalSpec.amounts?.[column.key] !== undefined
    totalRow[column.key] = hasAmount ? formatLedgerAmount(totalSpec.amounts[column.key]) : ''
  }
  return totalRow
}

function findTieOutChip(tieOutRows) {
  if (tieOutRows.some((tieOutRow) => tieOutRow?.is_mapped !== true)) return TIE_OUT_CHIPS.notMapped
  const hasDifference = tieOutRows.some((tieOutRow) => toSignedCents(tieOutRow.difference) !== 0)
  return hasDifference ? TIE_OUT_CHIPS.difference : TIE_OUT_CHIPS.tied
}

function buildTieOutRow(tieOutRow) {
  const isMapped = tieOutRow?.is_mapped === true
  const accounts = Array.isArray(tieOutRow?.accounts) ? tieOutRow.accounts : []
  return {
    key: tieOutRow?.key,
    labelText: tieOutRow?.label ?? '',
    accountText: accounts.map((account) => `${account.code} ${account.name}`).join(ACCOUNT_SEPARATOR),
    reportText: formatLedgerAmount(tieOutRow?.report_total),
    ledgerText: formatLedgerAmount(tieOutRow?.ledger_total),
    differenceText: formatLedgerAmount(tieOutRow?.difference),
    hasDifference: isMapped && toSignedCents(tieOutRow.difference) !== 0,
  }
}

export function buildPayrollTieOutPanel(tieOutRows) {
  if (!Array.isArray(tieOutRows)) return null
  const chip = findTieOutChip(tieOutRows)
  return {
    chip,
    rows: tieOutRows.map(buildTieOutRow),
    message: chip === TIE_OUT_CHIPS.notMapped ? TIE_OUT_NOT_MAPPED_MESSAGE : '',
  }
}

function compareEmployees(firstEmployee, secondEmployee) {
  return (
    String(firstEmployee.last_name).localeCompare(String(secondEmployee.last_name)) ||
    String(firstEmployee.first_name).localeCompare(String(secondEmployee.first_name)) ||
    firstEmployee.id - secondEmployee.id
  )
}

export function mergeFilingEmployees(employeeResponses) {
  if (!Array.isArray(employeeResponses)) return []
  const employeesById = new Map()
  const employeeList = employeeResponses
    .flatMap((employeeResponse) => (Array.isArray(employeeResponse?.employees) ? employeeResponse.employees : []))
    .filter(isRecordObject)
  for (const employee of employeeList) employeesById.set(employee.id, employee)
  return [...employeesById.values()].sort(compareEmployees)
}

export function createGovernmentYearFilters(todayIso) {
  const dateMatch = ISO_DATE_PATTERN.exec(todayIso)
  return { year: dateMatch === null ? '' : dateMatch[1], employeeId: '' }
}

export function buildGovernmentYearParams(yearFilters) {
  const yearText = yearFilters?.year ?? ''
  return findYearError(yearText) === '' ? { year: Number(yearText) } : null
}
