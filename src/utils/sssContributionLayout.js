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
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const CSV_FILE_SLUG = 'sss-contribution-list'
const TOTAL_KEY = 'total'

// agency layout: change a column here and the screen rows and the CSV follow
export const SSS_CONTRIBUTION_COLUMNS = freezeColumns([
  { key: 'sss_no', label: 'SS Number', isId: true },
  { key: 'last_name', label: 'Last Name' },
  { key: 'first_name', label: 'First Name' },
  { key: 'middle_name', label: 'Middle Name' },
  { key: 'msc', label: 'MSC', isAmount: true },
  { key: 'ee_share', label: 'EE Share', isAmount: true },
  { key: 'mpf_ee', label: 'MPF EE', isAmount: true },
  { key: 'ee_total', label: 'EE Total', isAmount: true },
  { key: 'er_share', label: 'ER Share', isAmount: true },
  { key: 'mpf_er', label: 'MPF ER', isAmount: true },
  { key: 'ec', label: 'EC', isAmount: true },
  { key: 'er_total', label: 'ER Total', isAmount: true },
  { key: 'total', label: 'Total', isAmount: true },
])

export const SSS_CONTRIBUTION_SCREEN_COLUMNS = buildScreenColumns(SSS_CONTRIBUTION_COLUMNS)

export function buildSssContributionRows(report) {
  if (report === null || typeof report !== 'object') return []
  const employeeRows = buildEmployeeRows(SSS_CONTRIBUTION_COLUMNS, hasEmployeeRows(report) ? report.employees : [])
  const totalRow = buildTotalRow(SSS_CONTRIBUTION_COLUMNS, { key: TOTAL_KEY, label: TOTAL_LABEL, amounts: report.totals })
  return [...employeeRows, { ...totalRow, msc: NO_VALUE_LABEL }]
}

export function buildSssContributionCsv(report) {
  return buildEmployeesCsv(SSS_CONTRIBUTION_COLUMNS, report?.employees)
}

export function buildSssContributionCsvFileName(report) {
  return buildCsvFileName(CSV_FILE_SLUG, report?.month ?? '')
}
