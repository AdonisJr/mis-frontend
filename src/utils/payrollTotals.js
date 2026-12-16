import { formatLedgerAmount, formatLedgerCell } from '@/utils/generalLedgerDisplay.js'
import { pluralizeEmployeeCount } from '@/utils/payrollRunDisplay.js'

const AMOUNT_PREFIX = 'amount-'
const MONEY_PREFIX = 'money-'
const NO_DEPARTMENT_LABEL = 'No department'
const TOTAL_LABEL = 'Total'

// be sends every total; fe formats them and never adds amounts up (D11)
export const REGISTER_MONEY_COLUMNS = Object.freeze(
  [
    { key: 'gross_pay', label: 'Gross pay' },
    { key: 'employee_shares', label: 'Contributions' },
    { key: 'withholding_tax', label: 'Tax' },
    { key: 'deductions', label: 'Other deductions' },
    { key: 'deferred', label: 'Deferred' },
    { key: 'net_pay', label: 'Net pay' },
    { key: 'employer_shares', label: 'Employer shares' },
  ].map((column) => Object.freeze(column)),
)

function buildTotalItem(label, amountText) {
  return { key: label, label, text: formatLedgerAmount(amountText) }
}

export function buildRunTotalItems(run) {
  if (typeof run?.computed_at !== 'string') return []
  const totals = run.totals ?? {}
  return [
    buildTotalItem('Gross pay', totals.gross_pay),
    buildTotalItem('Employee contributions', totals.employee_shares),
    buildTotalItem('Withholding tax', totals.withholding_tax),
    buildTotalItem('Other deductions', totals.deductions),
    buildTotalItem('Net pay', totals.net_pay),
    buildTotalItem('Employer contributions', totals.employer_shares),
    buildTotalItem('Deferred', totals.deferred),
  ]
}

export function buildAmountCells(columns, record) {
  const amountCells = {}
  for (const column of columns ?? []) {
    amountCells[AMOUNT_PREFIX + column.key] = formatLedgerCell(record?.amounts?.[column.key])
  }
  for (const column of REGISTER_MONEY_COLUMNS) {
    amountCells[MONEY_PREFIX + column.key] = formatLedgerCell(record?.[column.key])
  }
  return amountCells
}

export function buildDepartmentTotalRows(register) {
  if (!Array.isArray(register?.department_totals)) return []
  return register.department_totals.map((departmentTotal) => ({
    key: `department-${departmentTotal.department?.id ?? 'none'}`,
    cells: {
      label: departmentTotal.department?.name ?? NO_DEPARTMENT_LABEL,
      count: String(departmentTotal.employee_count),
      ...buildAmountCells(register.columns, departmentTotal),
    },
  }))
}

export function buildGrandTotalRow(register) {
  if (!register?.totals) return null
  return {
    key: 'grand-total',
    cells: {
      employee: TOTAL_LABEL,
      department: pluralizeEmployeeCount(register.totals.employee_count),
      ...buildAmountCells(register.columns, register.totals),
    },
  }
}
