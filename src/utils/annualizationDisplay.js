import { parseYearText } from '@/utils/accountingPeriodDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { formatRunNumber } from '@/utils/payrollRunDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'
import { formatYearEndEmployee } from '@/utils/thirteenthMonthDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'
import { toCents } from '@/utils/moneyDisplay.js'

export const ANNUALIZATION_COLUMNS = Object.freeze(
  [
    { key: 'employee', label: 'Employee' },
    { key: 'present_taxable_compensation', label: 'Taxable (this employer)' },
    { key: 'present_tax_withheld', label: 'Withheld (this employer)' },
    { key: 'previous_taxable_compensation', label: 'Taxable (previous)' },
    { key: 'previous_tax_withheld', label: 'Withheld (previous)' },
    { key: 'annual_taxable_compensation', label: 'Annual taxable' },
    { key: 'annual_tax_due', label: 'Annual tax' },
    { key: 'total_tax_withheld', label: 'Total withheld' },
    { key: 'adjustment', label: 'Adjustment' },
    { key: 'status', label: 'Status' },
  ].map(Object.freeze),
)

export const TAX_ANNUALIZATION_COLUMNS = Object.freeze(
  [
    { key: 'employee', label: 'Employee' },
    { key: 'year', label: 'Year' },
    { key: 'annual_taxable_compensation', label: 'Annual taxable' },
    { key: 'annual_tax_due', label: 'Annual tax' },
    { key: 'total_tax_withheld', label: 'Total withheld' },
    { key: 'adjustment', label: 'Adjustment' },
    { key: 'run', label: 'Run' },
    { key: 'updated_at', label: 'Updated' },
  ].map(Object.freeze),
)

export const PREVIOUS_EMPLOYER_COLUMNS = Object.freeze(
  [
    { key: 'year', label: 'Year' },
    { key: 'employer_name', label: 'Employer' },
    { key: 'employer_tin', label: 'TIN' },
    { key: 'taxable_compensation', label: 'Taxable' },
    { key: 'non_taxable_compensation', label: 'Non-taxable' },
    { key: 'tax_withheld', label: 'Tax withheld' },
  ].map(Object.freeze),
)

const ADDITIONAL_TAX_CHIP_LABEL = 'Additional tax'
const REFUND_CHIP_LABEL = 'Refund'
const NO_CHANGE_CHIP_LABEL = 'No change'
const OPEN_RUNS_CHIP = Object.freeze({ label: 'Open runs', colorClass: 'bg-warning-soft text-warning' })
const PREVIOUS_EMPLOYER_TEXT = 'Has previous employer'
const APPLIED_PREFIX = 'Applied in '
const ALREADY_APPLIED_REASON = ' — already applied'
const HAS_OPEN_RUNS_REASON = ' — has open runs'

export function getAdjustmentChip(figureRow) {
  if (toCents(figureRow?.additional_tax) > 0) {
    return { label: ADDITIONAL_TAX_CHIP_LABEL, colorClass: 'bg-warning-soft text-warning', amountText: formatLedgerAmount(figureRow.additional_tax) }
  }
  if (toCents(figureRow?.tax_refund) > 0) {
    return { label: REFUND_CHIP_LABEL, colorClass: 'bg-success-soft text-success', amountText: formatLedgerAmount(figureRow.tax_refund) }
  }
  return { label: NO_CHANGE_CHIP_LABEL, colorClass: 'bg-neutral-soft text-neutral', amountText: NO_VALUE_LABEL }
}

function buildAnnualizationRow(employeeRow) {
  const stored = employeeRow.stored ?? null
  return {
    key: `employee-${employeeRow.employee?.id}`,
    employee: employeeRow.employee,
    employeeText: formatYearEndEmployee(employeeRow.employee),
    presentTaxableText: formatLedgerAmount(employeeRow.present_taxable_compensation),
    presentWithheldText: formatLedgerAmount(employeeRow.present_tax_withheld),
    previousTaxableText: formatLedgerAmount(employeeRow.previous_taxable_compensation),
    previousWithheldText: formatLedgerAmount(employeeRow.previous_tax_withheld),
    annualTaxableText: formatLedgerAmount(employeeRow.annual_taxable_compensation),
    annualTaxText: formatLedgerAmount(employeeRow.annual_tax_due),
    totalWithheldText: formatLedgerAmount(employeeRow.total_tax_withheld),
    adjustmentChip: getAdjustmentChip(employeeRow),
    openRunsChip: employeeRow.has_open_runs === true ? OPEN_RUNS_CHIP : null,
    previousEmployerText: employeeRow.has_previous_employer === true ? PREVIOUS_EMPLOYER_TEXT : '',
    storedRunId: stored === null ? null : stored.payroll_run_id,
    storedText: stored === null ? '' : APPLIED_PREFIX + formatRunNumber({ id: stored.payroll_run_id, run_number: stored.run_number }),
  }
}

export function buildAnnualizationRows(employeeRows) {
  if (!Array.isArray(employeeRows)) return []
  return employeeRows.map(buildAnnualizationRow)
}

export function buildAnnualizationParams(previewFilters) {
  const previewParams = { page: applyPageChange({ page: FIRST_PAGE }, previewFilters?.page).page }
  const yearNumber = parseYearText(String(previewFilters?.year ?? ''))
  const searchText = normalizeSearchText(previewFilters?.search)
  if (yearNumber !== null) previewParams.year = yearNumber
  if (searchText !== '') previewParams.search = searchText
  return previewParams
}

function buildTaxAnnualizationRow(result) {
  return {
    key: `result-${result.id}`,
    employeeText: formatYearEndEmployee(result.employee),
    yearText: String(result.year),
    annualTaxableText: formatLedgerAmount(result.annual_taxable_compensation),
    annualTaxText: formatLedgerAmount(result.annual_tax_due),
    totalWithheldText: formatLedgerAmount(result.total_tax_withheld),
    adjustmentChip: getAdjustmentChip(result),
    runId: result.payroll_run?.id ?? null,
    runText: formatRunNumber(result.payroll_run),
    updatedAtText: formatManilaTimestamp(result.updated_at),
  }
}

export function buildTaxAnnualizationRows(results) {
  if (!Array.isArray(results)) return []
  return results.map(buildTaxAnnualizationRow)
}

export function buildPreviousEmployerRows(incomes) {
  if (!Array.isArray(incomes)) return []
  return incomes.map((income) => ({
    key: `income-${income.id}`,
    income,
    yearText: String(income.year),
    employerName: income.employer_name,
    employerTinText: typeof income.employer_tin === 'string' && income.employer_tin !== '' ? income.employer_tin : NO_VALUE_LABEL,
    taxableText: formatLedgerAmount(income.taxable_compensation),
    nonTaxableText: formatLedgerAmount(income.non_taxable_compensation),
    taxWithheldText: formatLedgerAmount(income.tax_withheld),
  }))
}

function findAnnualizationReason(employeeRow) {
  if (employeeRow.has_open_runs === true) return HAS_OPEN_RUNS_REASON
  return (employeeRow.stored ?? null) === null ? '' : ALREADY_APPLIED_REASON
}

export function buildAnnualizationPickerOptions(employeeRows, activeEmployeeIds) {
  if (!Array.isArray(employeeRows) || !(activeEmployeeIds instanceof Set)) return []
  return employeeRows
    .filter((employeeRow) => activeEmployeeIds.has(employeeRow.employee?.id))
    .map((employeeRow) => {
      const reasonText = findAnnualizationReason(employeeRow)
      return {
        value: String(employeeRow.employee.id),
        label: formatYearEndEmployee(employeeRow.employee) + reasonText,
        isUsable: reasonText === '',
        reasonText,
      }
    })
}

