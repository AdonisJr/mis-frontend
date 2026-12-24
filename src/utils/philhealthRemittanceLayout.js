import { buildCsvFileName } from '@/utils/csvExport.js'
import {
  TOTAL_LABEL,
  buildEmployeeRows,
  buildEmployeesCsv,
  buildScreenColumns,
  buildTotalRow,
  freezeColumns,
  hasEmployeeRows,
} from '@/utils/governmentReportDisplay.js'

const CSV_FILE_SLUG = 'philhealth-remittance'
const TOTAL_KEY = 'total'

// agency layout: change a column here and the screen rows and the CSV follow
export const PHILHEALTH_REMITTANCE_COLUMNS = freezeColumns([
  { key: 'philhealth_no', label: 'PhilHealth Number', isId: true },
  { key: 'last_name', label: 'Last Name' },
  { key: 'first_name', label: 'First Name' },
  { key: 'middle_name', label: 'Middle Name' },
  { key: 'basic_salary', label: 'Monthly Basic Salary', isAmount: true },
  { key: 'ee_share', label: 'Personal Share', isAmount: true },
  { key: 'er_share', label: 'Employer Share', isAmount: true },
  { key: 'total', label: 'Total', isAmount: true },
])

export const PHILHEALTH_REMITTANCE_SCREEN_COLUMNS = buildScreenColumns(PHILHEALTH_REMITTANCE_COLUMNS)

export function buildPhilhealthRemittanceRows(report) {
  if (report === null || typeof report !== 'object') return []
  const employeeRows = buildEmployeeRows(PHILHEALTH_REMITTANCE_COLUMNS, hasEmployeeRows(report) ? report.employees : [])
  const totalRow = buildTotalRow(PHILHEALTH_REMITTANCE_COLUMNS, { key: TOTAL_KEY, label: TOTAL_LABEL, amounts: report.totals })
  return [...employeeRows, totalRow]
}

export function buildPhilhealthRemittanceCsv(report) {
  return buildEmployeesCsv(PHILHEALTH_REMITTANCE_COLUMNS, report?.employees)
}

export function buildPhilhealthRemittanceCsvFileName(report) {
  return buildCsvFileName(CSV_FILE_SLUG, report?.month ?? '')
}
