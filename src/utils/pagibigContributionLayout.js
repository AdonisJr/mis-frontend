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

const CSV_FILE_SLUG = 'pagibig-mcrf'
const TOTAL_KEY = 'total'

// agency layout: change a column here and the screen rows and the CSV follow
export const PAGIBIG_CONTRIBUTION_COLUMNS = freezeColumns([
  { key: 'pagibig_mid', label: 'Pag-IBIG MID No.', isId: true },
  { key: 'last_name', label: 'Last Name' },
  { key: 'first_name', label: 'First Name' },
  { key: 'middle_name', label: 'Middle Name' },
  { key: 'monthly_compensation', label: 'Monthly Compensation', isAmount: true },
  { key: 'ee_share', label: 'EE Share', isAmount: true },
  { key: 'er_share', label: 'ER Share', isAmount: true },
  { key: 'total', label: 'Total', isAmount: true },
])

export const PAGIBIG_CONTRIBUTION_SCREEN_COLUMNS = buildScreenColumns(PAGIBIG_CONTRIBUTION_COLUMNS)

export function buildPagibigContributionRows(report) {
  if (report === null || typeof report !== 'object') return []
  const employeeRows = buildEmployeeRows(PAGIBIG_CONTRIBUTION_COLUMNS, hasEmployeeRows(report) ? report.employees : [])
  const totalRow = buildTotalRow(PAGIBIG_CONTRIBUTION_COLUMNS, { key: TOTAL_KEY, label: TOTAL_LABEL, amounts: report.totals })
  return [...employeeRows, totalRow]
}

export function buildPagibigContributionCsv(report) {
  return buildEmployeesCsv(PAGIBIG_CONTRIBUTION_COLUMNS, report?.employees)
}

export function buildPagibigContributionCsvFileName(report) {
  return buildCsvFileName(CSV_FILE_SLUG, report?.month ?? '')
}
