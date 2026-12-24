import { buildCsvFileName, buildCsvText } from '@/utils/csvExport.js'
import { buildAnnualAmountSource, buildAnnualCsvCells } from '@/utils/bir2316Layout.js'
import {
  TOTAL_LABEL,
  buildEmployeeRows,
  buildScreenColumns,
  buildTotalRow,
  freezeColumns,
  hasEmployeeRows,
} from '@/utils/governmentReportDisplay.js'

const CSV_FILE_SLUG = 'alphalist'
const TOTAL_KEY = 'total'

// agency layout: change a column here and the screen rows and the CSV follow
export const ALPHALIST_COLUMNS = freezeColumns([
  { key: 'seq', label: 'Seq No' },
  { key: 'tin', label: 'TIN', isId: true },
  { key: 'last_name', label: 'Last Name' },
  { key: 'first_name', label: 'First Name' },
  { key: 'middle_name', label: 'Middle Name' },
  { key: 'period_from', label: 'Employment From', isDate: true },
  { key: 'period_to', label: 'Employment To', isDate: true },
  { key: 'gross_compensation', label: 'Gross Compensation', isAmount: true },
  { key: 'total_non_taxable', label: 'Non-Taxable Compensation', isAmount: true },
  { key: 'taxable_compensation', label: 'Taxable Compensation Present', isAmount: true },
  { key: 'previous_taxable_compensation', label: 'Taxable Compensation Previous', isAmount: true },
  { key: 'annual_taxable_compensation', label: 'Total Taxable Compensation', isAmount: true },
  { key: 'tax_due', label: 'Tax Due', isAmount: true },
  { key: 'tax_withheld', label: 'Tax Withheld Present', isAmount: true },
  { key: 'previous_tax_withheld', label: 'Tax Withheld Previous', isAmount: true },
  { key: 'additional_tax', label: 'Additional Tax', isAmount: true },
  { key: 'tax_refund', label: 'Refund', isAmount: true },
])

export const ALPHALIST_SCREEN_COLUMNS = buildScreenColumns(ALPHALIST_COLUMNS)

export function buildAlphalistTabs(alphalist) {
  if (!Array.isArray(alphalist?.schedules)) return []
  return alphalist.schedules.map((schedule) => ({ key: schedule.key, label: schedule.label }))
}

export function findAlphalistSchedule(alphalist, scheduleKey) {
  if (!Array.isArray(alphalist?.schedules)) return null
  return alphalist.schedules.find((schedule) => schedule.key === scheduleKey) ?? null
}

function buildScreenSourceRow(employeeRow, rowIndex) {
  return {
    employee: employeeRow.employee,
    seq: rowIndex + 1,
    tin: employeeRow.tin,
    period_from: employeeRow.period_from,
    period_to: employeeRow.period_to,
    ...buildAnnualAmountSource(employeeRow),
  }
}

export function buildAlphalistRows(schedule) {
  if (schedule === null || typeof schedule !== 'object') return []
  if (hasEmployeeRows(schedule) && schedule.employees.length === 0) return []
  const sourceRows = hasEmployeeRows(schedule) ? schedule.employees.map(buildScreenSourceRow) : []
  const totalRow = buildTotalRow(ALPHALIST_COLUMNS, { key: TOTAL_KEY, label: TOTAL_LABEL, amounts: schedule.totals })
  return [...buildEmployeeRows(ALPHALIST_COLUMNS, sourceRows), totalRow]
}

export function buildAlphalistCsv(schedule) {
  if (!hasEmployeeRows(schedule)) return ''
  const csvRows = schedule.employees.map((employeeRow, rowIndex) => ({ seq: rowIndex + 1, ...buildAnnualCsvCells(employeeRow) }))
  return buildCsvText(ALPHALIST_COLUMNS, csvRows)
}

export function buildAlphalistCsvFileName(alphalist, scheduleKey) {
  return buildCsvFileName(`${CSV_FILE_SLUG}-${scheduleKey}`, alphalist?.year ?? '')
}
