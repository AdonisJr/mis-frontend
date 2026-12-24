import { buildCsvFileName, buildCsvText } from '@/utils/csvExport.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import {
  buildCsvAmountCells,
  buildCsvNameCells,
  buildPesoCells,
  buildPrintItem,
  formatCsvDate,
  formatCsvIdNumber,
  formatEmployerTin,
  hasEmployeeRows,
} from '@/utils/governmentReportDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const BIR_2316_TITLE = 'BIR Form 2316 — Certificate of Compensation Payment / Tax Withheld'
export const NOT_ANNUALIZED_NOTE = 'No year-end annualization for this employee. Figures come from posted payroll only.'

const CSV_FILE_SLUG = 'bir-2316'
const ANNUALIZED_TEXT = 'Annualized'
const NOT_ANNUALIZED_TEXT = 'Not annualized'
const PERIOD_SEPARATOR = ' – '
const NOT_ANNUALIZED_CHIP = Object.freeze({ label: NOT_ANNUALIZED_TEXT, colorClass: 'bg-warning-soft text-warning' })
const MWE_CHIP = Object.freeze({ label: 'MWE', colorClass: 'bg-neutral-soft text-neutral' })

// mirrors the be 2316 row: each summary line reads one field of `present`, `previous` or `annual` (null blocks show —)
export const BIR_2316_SUMMARY_LINES = Object.freeze(
  [
    { key: 'present_gross', label: 'Gross compensation (present employer)', source: 'present', field: 'gross_compensation' },
    { key: 'present_non_taxable', label: 'Non-taxable compensation (present employer)', source: 'present', field: 'total_non_taxable' },
    { key: 'present_taxable', label: 'Taxable compensation (present employer)', source: 'present', field: 'taxable_compensation' },
    { key: 'previous_taxable', label: 'Taxable compensation (previous employer)', source: 'previous', field: 'taxable_compensation' },
    { key: 'annual_taxable', label: 'Total taxable compensation', source: 'annual', field: 'taxable_compensation' },
    { key: 'tax_due', label: 'Tax due', source: 'annual', field: 'tax_due' },
    { key: 'present_withheld', label: 'Tax withheld (present employer)', source: 'present', field: 'tax_withheld' },
    { key: 'previous_withheld', label: 'Tax withheld (previous employer)', source: 'previous', field: 'tax_withheld' },
    { key: 'total_withheld', label: 'Total tax withheld', source: 'annual', field: 'total_tax_withheld' },
    { key: 'additional_tax', label: 'Additional tax to be withheld', source: 'annual', field: 'additional_tax' },
    { key: 'tax_refund', label: 'Tax refund', source: 'annual', field: 'tax_refund' },
  ].map((line) => Object.freeze(line)),
)

export const BIR_2316_NON_TAXABLE_LINES = Object.freeze(
  [
    { key: 'mwe_basic', label: 'Statutory minimum wage (MWEs)' },
    { key: 'mwe_premiums', label: 'Holiday pay, overtime and night shift differential (MWEs)' },
    { key: 'thirteenth_month_and_other_benefits', label: '13th month pay and other benefits' },
    { key: 'de_minimis', label: 'De minimis benefits' },
    { key: 'employee_shares', label: 'SSS, PhilHealth and Pag-IBIG contributions (employee share)' },
    { key: 'other_non_taxable', label: 'Other non-taxable compensation' },
    { key: 'total_non_taxable', label: 'Total non-taxable compensation' },
  ].map((line) => Object.freeze(line)),
)

export const ANNUAL_AMOUNT_KEYS = Object.freeze([
  'gross_compensation',
  'total_non_taxable',
  'taxable_compensation',
  'tax_withheld',
  'previous_taxable_compensation',
  'previous_tax_withheld',
  'annual_taxable_compensation',
  'tax_due',
  'additional_tax',
  'tax_refund',
])

export const BIR_2316_COLUMNS = Object.freeze(
  [
    { key: 'tin', label: 'TIN' },
    { key: 'last_name', label: 'Last Name' },
    { key: 'first_name', label: 'First Name' },
    { key: 'middle_name', label: 'Middle Name' },
    { key: 'period_from', label: 'From' },
    { key: 'period_to', label: 'To' },
    { key: 'gross_compensation', label: 'Gross Compensation' },
    { key: 'total_non_taxable', label: 'Non-Taxable' },
    { key: 'taxable_compensation', label: 'Taxable Present' },
    { key: 'previous_taxable_compensation', label: 'Taxable Previous' },
    { key: 'tax_due', label: 'Tax Due' },
    { key: 'tax_withheld', label: 'Tax Withheld Present' },
    { key: 'previous_tax_withheld', label: 'Tax Withheld Previous' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

function toDisplayDate(isoDate) {
  return typeof isoDate === 'string' && isoDate !== '' ? formatDisplayDate(isoDate) : NO_VALUE_LABEL
}

function buildEmployeeParty(employeeRow) {
  const periodText = `${toDisplayDate(employeeRow.period_from)}${PERIOD_SEPARATOR}${toDisplayDate(employeeRow.period_to)}`
  const items = [
    buildPrintItem('TIN', employeeRow.tin),
    buildPrintItem('Name', formatEmployeeName(employeeRow.employee)),
    buildPrintItem('Birth date', toDisplayDate(employeeRow.employee?.birth_date)),
    buildPrintItem('Address', employeeRow.address),
    buildPrintItem('Period', periodText),
  ]
  if (employeeRow.separation_date) items.push(buildPrintItem('Separation date', toDisplayDate(employeeRow.separation_date)))
  return { key: 'employee', title: 'Part I — Employee', items }
}

function buildPresentEmployerParty(employer) {
  return {
    key: 'present-employer',
    title: 'Part II — Present employer',
    items: [
      buildPrintItem('TIN', formatEmployerTin(employer)),
      buildPrintItem('Name', employer?.registered_name),
      buildPrintItem('Address', employer?.address),
      buildPrintItem('ZIP code', employer?.zip_code),
    ],
  }
}

export function buildBir2316Parties(employeeRow, employer) {
  const parties = [buildEmployeeParty(employeeRow), buildPresentEmployerParty(employer)]
  if (employeeRow.previous) {
    parties.push({
      key: 'previous-employer',
      title: 'Part III — Previous employer',
      items: [buildPrintItem('TIN', employeeRow.previous.employer_tin), buildPrintItem('Name', employeeRow.previous.employer_name)],
    })
  }
  return parties
}

function buildSummaryLine(employeeRow, line) {
  return { key: line.key, label: line.label, text: formatLedgerAmount(employeeRow[line.source]?.[line.field]) }
}

export function buildBir2316Sections(employeeRow) {
  const nonTaxableCells = buildPesoCells(
    BIR_2316_NON_TAXABLE_LINES.map((line) => line.key),
    employeeRow.present,
  )
  return [
    {
      key: 'summary',
      title: 'Part IV-A — Summary',
      lines: BIR_2316_SUMMARY_LINES.map((line) => buildSummaryLine(employeeRow, line)),
    },
    {
      key: 'non-taxable',
      title: 'Part IV-B — Non-taxable compensation',
      lines: BIR_2316_NON_TAXABLE_LINES.map((line) => ({ key: line.key, label: line.label, text: nonTaxableCells[line.key] })),
    },
  ]
}

export function buildBir2316Status(employeeRow) {
  const isAnnualized = employeeRow?.is_annualized === true
  return {
    isAnnualized,
    chip: isAnnualized ? null : NOT_ANNUALIZED_CHIP,
    note: isAnnualized ? '' : NOT_ANNUALIZED_NOTE,
    mweChip: employeeRow?.is_minimum_wage_earner === true ? MWE_CHIP : null,
  }
}

export function buildAnnualAmountSource(employeeRow) {
  return {
    gross_compensation: employeeRow?.present?.gross_compensation,
    total_non_taxable: employeeRow?.present?.total_non_taxable,
    taxable_compensation: employeeRow?.present?.taxable_compensation,
    tax_withheld: employeeRow?.present?.tax_withheld,
    previous_taxable_compensation: employeeRow?.previous?.taxable_compensation,
    previous_tax_withheld: employeeRow?.previous?.tax_withheld,
    annual_taxable_compensation: employeeRow?.annual?.taxable_compensation,
    tax_due: employeeRow?.annual?.tax_due,
    additional_tax: employeeRow?.annual?.additional_tax,
    tax_refund: employeeRow?.annual?.tax_refund,
  }
}

export function buildAnnualCsvCells(employeeRow) {
  return {
    tin: formatCsvIdNumber(employeeRow?.tin),
    ...buildCsvNameCells(employeeRow?.employee),
    period_from: formatCsvDate(employeeRow?.period_from),
    period_to: formatCsvDate(employeeRow?.period_to),
    ...buildCsvAmountCells(ANNUAL_AMOUNT_KEYS, buildAnnualAmountSource(employeeRow)),
  }
}

export function buildBir2316Csv(bir2316) {
  if (!hasEmployeeRows(bir2316)) return ''
  const csvRows = bir2316.employees.map((employeeRow) => ({
    ...buildAnnualCsvCells(employeeRow),
    status: employeeRow.is_annualized === true ? ANNUALIZED_TEXT : NOT_ANNUALIZED_TEXT,
  }))
  return buildCsvText(BIR_2316_COLUMNS, csvRows)
}

export function buildBir2316CsvFileName(bir2316) {
  return buildCsvFileName(CSV_FILE_SLUG, bir2316?.year ?? '')
}

export function buildBir2316BatchItems(bir2316) {
  return [
    buildPrintItem('Employees', String(bir2316?.employee_count ?? '')),
    buildPrintItem(NOT_ANNUALIZED_TEXT, String(bir2316?.totals?.not_annualized_count ?? '')),
  ]
}
