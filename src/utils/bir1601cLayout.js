import { buildCsvFileName, buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { freezeColumns } from '@/utils/governmentReportDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'

const CSV_FILE_SLUG = 'bir-1601c'

// mirrors the be bir_1601c response: the first nine lines live under `compensation`, the last three at the top level
export const BIR_1601C_LINES = freezeColumns([
  { key: 'gross_compensation', label: 'Total amount of compensation', isCompensation: true },
  { key: 'mwe_basic', label: 'Statutory minimum wage (MWEs)', isCompensation: true },
  { key: 'mwe_premiums', label: 'Holiday pay, overtime and night shift differential (MWEs)', isCompensation: true },
  { key: 'thirteenth_month_and_other_benefits', label: '13th month pay and other benefits', isCompensation: true },
  { key: 'de_minimis', label: 'De minimis benefits', isCompensation: true },
  { key: 'employee_shares', label: 'SSS, PhilHealth and Pag-IBIG contributions (employee share)', isCompensation: true },
  { key: 'other_non_taxable', label: 'Other non-taxable compensation', isCompensation: true },
  { key: 'total_non_taxable', label: 'Total non-taxable compensation', isCompensation: true },
  { key: 'taxable_compensation', label: 'Taxable compensation', isCompensation: true },
  { key: 'tax_withheld', label: 'Total taxes withheld', isCompensation: false },
  { key: 'adjustments', label: 'Adjustment of taxes withheld from previous months', isCompensation: false },
  { key: 'tax_to_remit', label: 'Tax required to be remitted', isCompensation: false },
])

export const BIR_1601C_COLUMNS = freezeColumns([
  { key: 'line', label: 'Item' },
  { key: 'amount', label: 'Amount', isAmount: true },
])

export const BIR_1601C_SCREEN_COLUMNS = BIR_1601C_COLUMNS

function readLineAmount(report, line) {
  return line.isCompensation ? report.compensation?.[line.key] : report[line.key]
}

export function buildBir1601cRows(report) {
  if (report === null || typeof report !== 'object') return []
  return BIR_1601C_LINES.map((line) => ({
    key: line.key,
    line: line.label,
    amount: formatLedgerAmount(readLineAmount(report, line)),
    isTotal: false,
  }))
}

export function buildBir1601cCsv(report) {
  if (report === null || typeof report !== 'object') return ''
  return buildCsvText(
    BIR_1601C_COLUMNS,
    BIR_1601C_LINES.map((line) => ({ line: line.label, amount: formatCsvAmount(readLineAmount(report, line)) })),
  )
}

export function buildBir1601cCsvFileName(report) {
  return buildCsvFileName(CSV_FILE_SLUG, report?.month ?? '')
}
