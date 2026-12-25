import { buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { buildAmountCells, REGISTER_MONEY_COLUMNS } from '@/utils/payrollTotals.js'
import {
  formatRunNumber,
  formatRunPeriod,
  getRunStatusChip,
  formatRunTypeText,
} from '@/utils/payrollRunDisplay.js'
import { buildPrintItem } from '@/utils/reportDisplay.js'

const AMOUNT_PREFIX = 'amount-'
const MONEY_PREFIX = 'money-'
const EMPLOYER_KINDS = Object.freeze(['employer_share', 'employer_cost'])
const EMPLOYER_SUFFIX = ' (employer)'
const TOTAL_LABEL = 'Total'
const NO_DEPARTMENT_TEXT = ''

function buildItemColumnLabel(column) {
  if (!EMPLOYER_KINDS.includes(column.kind) || column.name.endsWith(EMPLOYER_SUFFIX)) return column.name
  return column.name + EMPLOYER_SUFFIX
}

function buildItemColumns(register) {
  const itemColumns = Array.isArray(register?.columns) ? register.columns : []
  return itemColumns.map((column) => ({
    key: AMOUNT_PREFIX + column.key,
    label: buildItemColumnLabel(column),
    isAmount: true,
  }))
}

function buildMoneyColumns() {
  return REGISTER_MONEY_COLUMNS.map((column) => ({ key: MONEY_PREFIX + column.key, label: column.label, isAmount: true }))
}

export function buildRegisterColumns(register) {
  return [
    { key: 'employee', label: 'Employee', isAmount: false },
    { key: 'department', label: 'Department', isAmount: false },
    ...buildItemColumns(register),
    ...buildMoneyColumns(),
  ]
}

export function buildDepartmentColumns(register) {
  return [
    { key: 'label', label: 'Department', isAmount: false },
    { key: 'count', label: 'Employees', isAmount: false },
    ...buildItemColumns(register),
    ...buildMoneyColumns(),
  ]
}

export function buildRegisterRows(register) {
  if (!Array.isArray(register?.rows)) return []
  return register.rows.map((row) => ({
    key: `line-${row.line_id}`,
    cells: {
      employee: formatEmployeeName(row.employee),
      department: row.employee?.department?.name ?? NO_DEPARTMENT_TEXT,
      ...buildAmountCells(register.columns, row),
    },
  }))
}

function buildCsvColumns(register) {
  const csvColumns = [
    { key: 'employee_no', label: 'Employee no.' },
    { key: 'employee', label: 'Employee' },
    { key: 'department', label: 'Department' },
  ]
  return [...csvColumns, ...buildItemColumns(register), ...buildMoneyColumns()]
}

function buildCsvAmounts(register, record) {
  const csvAmounts = {}
  for (const column of register.columns ?? []) {
    csvAmounts[AMOUNT_PREFIX + column.key] = formatCsvAmount(record?.amounts?.[column.key])
  }
  for (const column of REGISTER_MONEY_COLUMNS) {
    csvAmounts[MONEY_PREFIX + column.key] = formatCsvAmount(record?.[column.key])
  }
  return csvAmounts
}

function buildCsvRow(register, row) {
  return {
    employee_no: row.employee?.employee_no ?? '',
    employee: formatEmployeeName(row.employee),
    department: row.employee?.department?.name ?? NO_DEPARTMENT_TEXT,
    ...buildCsvAmounts(register, row),
  }
}

export function buildRegisterCsv(register) {
  if (!Array.isArray(register?.rows)) return ''
  const employeeRows = register.rows.map((row) => buildCsvRow(register, row))
  const totalRow = { employee: TOTAL_LABEL, ...buildCsvAmounts(register, register.totals) }
  return buildCsvText(buildCsvColumns(register), [...employeeRows, totalRow])
}

export function buildRegisterCsvFileName(register) {
  const runNumber = register?.payroll_run?.run_number
  return runNumber ? `payroll-register-${runNumber}.csv` : `payroll-register-run-${register?.payroll_run?.id}.csv`
}

export function buildRegisterPrintItems(register) {
  const run = register?.payroll_run
  if (!run) return []
  return [
    buildPrintItem('Run no.', formatRunNumber(run)),
    buildPrintItem('Type', formatRunTypeText(run)),
    buildPrintItem('Period', formatRunPeriod(run)),
    buildPrintItem('Pay date', formatDisplayDate(run.pay_date)),
    buildPrintItem('Status', getRunStatusChip(run.status).label),
    buildPrintItem('Employees', String(register.totals?.employee_count ?? '')),
  ]
}
