import { parseYearText } from '@/utils/accountingPeriodDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { toCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'
import { parsePartPercent } from '@/utils/yearEndRunForm.js'

export const THIRTEENTH_MONTH_COLUMNS = Object.freeze(
  [
    { key: 'employee', label: 'Employee' },
    { key: 'hire_date', label: 'Hired' },
    { key: 'eligibility', label: 'Eligibility' },
    { key: 'basic_pay', label: 'Basic pay' },
    { key: 'basic_deductions', label: 'Absences / lates / unpaid' },
    { key: 'thirteenth_month_basic', label: '13th-month basic' },
    { key: 'entitlement', label: 'Entitlement' },
    { key: 'paid_to_date', label: 'Paid to date' },
    { key: 'due', label: 'Due' },
    { key: 'exempt', label: 'Exempt' },
    { key: 'taxable', label: 'Taxable' },
  ].map(Object.freeze),
)

// mirrors be TaxExemptionCeiling::KEYS
export const CEILING_KEY_OPTIONS = Object.freeze([
  Object.freeze({ value: 'thirteenth_month_and_other_benefits', label: '13th month and other benefits' }),
])

export const CEILING_COLUMNS = Object.freeze(
  [
    { key: 'key', label: 'Exemption' },
    { key: 'amount', label: 'Ceiling' },
    { key: 'effective_from', label: 'Effective from' },
    { key: 'status', label: 'Status' },
    { key: 'created_by', label: 'Created by' },
  ].map(Object.freeze),
)

const ELIGIBLE_CHIP = Object.freeze({ label: 'Eligible', colorClass: 'bg-success-soft text-success' })
const UNDER_ONE_MONTH_CHIP = Object.freeze({ label: 'Under 1 month', colorClass: 'bg-neutral-soft text-neutral' })
const IN_FORCE_CHIP = Object.freeze({ label: 'In force', colorClass: 'bg-success-soft text-success' })
const FULL_PERCENT_TEXT = 'Full'
const EMPLOYEE_SEPARATOR = ' · '
const UNDER_ONE_MONTH_REASON = ' — under 1 month of service'
const NOTHING_DUE_REASON = ' — nothing due'

export function formatDateOrDash(isoDate) {
  if (typeof isoDate !== 'string' || isoDate === '') return NO_VALUE_LABEL
  return formatDisplayDate(isoDate)
}

export function formatYearEndEmployee(employee) {
  return [employee?.employee_no, formatEmployeeName(employee)].filter((part) => typeof part === 'string' && part !== '').join(EMPLOYEE_SEPARATOR)
}

export function getEligibilityChip(isEligible) {
  return isEligible === true ? ELIGIBLE_CHIP : UNDER_ONE_MONTH_CHIP
}

function buildThirteenthMonthRow(employeeRow) {
  return {
    key: `employee-${employeeRow.employee?.id}`,
    employeeText: formatYearEndEmployee(employeeRow.employee),
    hireDateText: formatDateOrDash(employeeRow.hire_date),
    eligibilityChip: getEligibilityChip(employeeRow.is_eligible),
    basicPayText: formatLedgerAmount(employeeRow.basic_pay),
    basicDeductionsText: formatLedgerAmount(employeeRow.basic_deductions),
    thirteenthMonthBasicText: formatLedgerAmount(employeeRow.thirteenth_month_basic),
    entitlementText: formatLedgerAmount(employeeRow.entitlement),
    paidToDateText: formatLedgerAmount(employeeRow.paid_to_date),
    dueText: formatLedgerAmount(employeeRow.due),
    exemptText: formatLedgerAmount(employeeRow.exempt),
    taxableText: formatLedgerAmount(employeeRow.taxable),
  }
}

export function buildThirteenthMonthRows(employeeRows) {
  if (!Array.isArray(employeeRows)) return []
  return employeeRows.map(buildThirteenthMonthRow)
}

export function buildThirteenthMonthSummaryItems(thirteenthMonth) {
  if (thirteenthMonth === null || typeof thirteenthMonth !== 'object') return []
  const percentText = Number.isInteger(thirteenthMonth.percent) ? `${thirteenthMonth.percent}%` : FULL_PERCENT_TEXT
  return [
    { key: 'year', label: 'Year', text: String(thirteenthMonth.year) },
    { key: 'eligibility_date', label: 'Eligibility checked on', text: formatDateOrDash(thirteenthMonth.eligibility_date) },
    { key: 'ceiling', label: 'Exemption ceiling', text: formatLedgerAmount(thirteenthMonth.ceiling) },
    { key: 'percent', label: 'Percent', text: percentText },
  ]
}

export function buildThirteenthMonthParams(previewFilters) {
  const previewParams = { page: applyPageChange({ page: FIRST_PAGE }, previewFilters?.page).page }
  const yearNumber = parseYearText(String(previewFilters?.year ?? ''))
  const percentNumber = parsePartPercent(previewFilters?.percent)
  const searchText = normalizeSearchText(previewFilters?.search)
  if (yearNumber !== null) previewParams.year = yearNumber
  if (typeof percentNumber === 'number' && !Number.isNaN(percentNumber)) previewParams.percent = percentNumber
  if (searchText !== '') previewParams.search = searchText
  return previewParams
}

export function buildCeilingRows(ceilings) {
  if (!Array.isArray(ceilings)) return []
  return ceilings.map((ceiling) => ({
    key: `ceiling-${ceiling.id}`,
    keyText: CEILING_KEY_OPTIONS.find((option) => option.value === ceiling.key)?.label ?? ceiling.key,
    amountText: formatLedgerAmount(ceiling.amount),
    effectiveFromText: formatDateOrDash(ceiling.effective_from),
    statusChip: ceiling.is_in_force === true ? IN_FORCE_CHIP : null,
    createdByName: ceiling.created_by?.name ?? NO_VALUE_LABEL,
  }))
}

function findThirteenthMonthReason(employeeRow) {
  if (employeeRow.is_eligible !== true) return UNDER_ONE_MONTH_REASON
  return toCents(employeeRow.due) > 0 ? '' : NOTHING_DUE_REASON
}

export function buildThirteenthMonthPickerOptions(employeeRows, activeEmployeeIds) {
  if (!Array.isArray(employeeRows) || !(activeEmployeeIds instanceof Set)) return []
  return employeeRows
    .filter((employeeRow) => activeEmployeeIds.has(employeeRow.employee?.id))
    .map((employeeRow) => {
      const reasonText = findThirteenthMonthReason(employeeRow)
      return {
        value: String(employeeRow.employee.id),
        label: formatYearEndEmployee(employeeRow.employee) + reasonText,
        isUsable: reasonText === '',
        reasonText,
      }
    })
}
