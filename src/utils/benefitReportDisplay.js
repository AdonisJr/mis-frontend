import { BENEFITS_TAB_QUERY, formatCoveredDependents } from '@/utils/benefitEnrollmentDisplay.js'
import { formatEligibilityText, formatPlanLabel, getPlanTypeLabel } from '@/utils/benefitPlanDisplay.js'
import { buildRateSummaryText, formatPremiumAmount } from '@/utils/benefitPremiumDisplay.js'
import { buildCsvFileName, buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { EMPLOYMENT_TYPE_OPTIONS, formatEmployeeName, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { formatRemittanceMonth } from '@/utils/remittanceDueDisplay.js'
import { buildPrintItem, findAsOfError } from '@/utils/reportDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import { EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze({ isAmount: false, ...column })))
}

export const ENROLLMENT_REPORT_COLUMNS = freezeColumns([
  { key: 'employee_no', label: 'Employee no.' },
  { key: 'employee', label: 'Employee' },
  { key: 'member_no', label: 'Member no.' },
  { key: 'effective_date', label: 'Effective date' },
  { key: 'end_date', label: 'End date' },
  { key: 'dependents', label: 'Dependents' },
  { key: 'monthly_premium', label: 'Monthly premium', isAmount: true },
  { key: 'employee_share', label: 'Employee share', isAmount: true },
  { key: 'employer_share', label: 'Employer share', isAmount: true },
])
export const PREMIUM_SUMMARY_COLUMNS = freezeColumns([
  { key: 'plan', label: 'Plan' },
  { key: 'type', label: 'Type' },
  { key: 'enrollees', label: 'Enrollees' },
  { key: 'employee_share', label: 'Employee share', isAmount: true },
  { key: 'employer_share', label: 'Employer share', isAmount: true },
  { key: 'total_premium', label: 'Total premium', isAmount: true },
])
export const COVERAGE_GAP_COLUMNS = freezeColumns([
  { key: 'employee_no', label: 'Employee no.' },
  { key: 'employee', label: 'Employee' },
  { key: 'department', label: 'Department' },
  { key: 'employment_type', label: 'Employment type' },
  { key: 'hire_date', label: 'Hire date' },
])

const ENROLLMENT_AMOUNT_KEYS = Object.freeze(['monthly_premium', 'employee_share', 'employer_share'])
const SUMMARY_AMOUNT_KEYS = Object.freeze(['employee_share', 'employer_share', 'total_premium'])
const TOTAL_KEY = 'total'
const TOTAL_LABEL = 'Total'
const ENROLLMENT_CSV_SLUG = 'benefit-enrollments'
const SUMMARY_CSV_SLUG = 'benefit-premium-summary'
const GAPS_CSV_SLUG = 'benefit-coverage-gaps'
const NO_RUNS_TEXT = 'No posted payroll runs in this month.'

export function createEnrollmentReportFilters(todayIso, planIdText) {
  return { benefit_plan_id: toIdText(planIdText), as_of: todayIso }
}

export function buildEnrollmentReportParams(reportFilters) {
  const planId = toRecordId(reportFilters?.benefit_plan_id)
  if (planId === null || findAsOfError(reportFilters.as_of) !== '') return null
  return { benefit_plan_id: planId, as_of: reportFilters.as_of }
}

export function buildCoverageGapParams(planIdText) {
  const planId = toRecordId(planIdText)
  return planId === null ? null : { benefit_plan_id: planId }
}

function formatShownAmounts(amountKeys, amountSource) {
  return Object.fromEntries(amountKeys.map((amountKey) => [amountKey, formatPremiumAmount(amountSource?.[amountKey])]))
}

function formatCsvAmounts(amountKeys, amountSource) {
  return Object.fromEntries(amountKeys.map((amountKey) => [amountKey, formatCsvAmount(amountSource?.[amountKey])]))
}

function toDateText(isoDate) {
  return isoDate ? formatDisplayDate(isoDate) : NO_VALUE_LABEL
}

function buildEnrollmentCells(reportRow) {
  return {
    employee_no: reportRow.employee?.employee_no ?? '',
    employee: formatEmployeeName(reportRow.employee),
    member_no: reportRow.member_no ?? '',
    dependents: formatCoveredDependents(reportRow.covered_dependents),
  }
}

export function buildEnrollmentReportRows(report) {
  if (!report || report.rows.length === 0) return []
  const enrolleeRows = report.rows.map((reportRow) => ({
    key: `enrollment-${reportRow.enrollment_id}`,
    ...buildEnrollmentCells(reportRow),
    effective_date: toDateText(reportRow.effective_date),
    end_date: toDateText(reportRow.end_date),
    ...formatShownAmounts(ENROLLMENT_AMOUNT_KEYS, reportRow),
    isTotal: false,
  }))
  const totalRow = {
    key: TOTAL_KEY,
    employee: `${TOTAL_LABEL} (${report.totals.enrollee_count} enrollees)`,
    dependents: `${report.totals.dependent_count} dependents`,
    ...formatShownAmounts(ENROLLMENT_AMOUNT_KEYS, report.totals),
    isTotal: true,
  }
  return [...enrolleeRows, totalRow]
}

export function buildPremiumSummaryRows(summary) {
  if (!summary) return []
  const planRows = summary.rows.map((summaryRow) => ({
    key: `plan-${summaryRow.benefit_plan.id}`,
    plan: formatPlanLabel(summaryRow.benefit_plan),
    type: getPlanTypeLabel(summaryRow.benefit_plan.type),
    enrollees: String(summaryRow.enrollee_count),
    ...formatShownAmounts(SUMMARY_AMOUNT_KEYS, summaryRow),
    isTotal: false,
  }))
  const totalRow = {
    key: TOTAL_KEY,
    plan: TOTAL_LABEL,
    type: '',
    enrollees: String(summary.totals.enrollee_count),
    ...formatShownAmounts(SUMMARY_AMOUNT_KEYS, summary.totals),
    isTotal: true,
  }
  return [...planRows, totalRow]
}

export function buildCoverageGapRows(gaps) {
  if (!gaps) return []
  return gaps.rows.map((gapRow) => ({
    key: `employee-${gapRow.employee.id}`,
    employee_no: gapRow.employee.employee_no,
    employee: formatEmployeeName(gapRow.employee),
    department: gapRow.employee.department ?? NO_VALUE_LABEL,
    employment_type: getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, gapRow.employment_type),
    hire_date: toDateText(gapRow.hire_date),
    to: {
      name: EMPLOYEE_DETAIL_ROUTE_NAME,
      params: { employeeId: String(gapRow.employee.id) },
      query: BENEFITS_TAB_QUERY,
    },
  }))
}

export function buildRunCountNote(summary) {
  if (!summary) return ''
  if (summary.run_count === 0) return NO_RUNS_TEXT
  return `From ${summary.run_count} posted payroll ${summary.run_count === 1 ? 'run' : 'runs'}.`
}

export function buildEnrollmentReportCsv(report) {
  const csvRows = report.rows.map((reportRow) => ({
    ...buildEnrollmentCells(reportRow),
    effective_date: reportRow.effective_date,
    end_date: reportRow.end_date ?? '',
    ...formatCsvAmounts(ENROLLMENT_AMOUNT_KEYS, reportRow),
  }))
  const totalRow = { employee: TOTAL_LABEL, ...formatCsvAmounts(ENROLLMENT_AMOUNT_KEYS, report.totals) }
  return buildCsvText(ENROLLMENT_REPORT_COLUMNS, [...csvRows, totalRow])
}

export function buildPremiumSummaryCsv(summary) {
  const csvRows = summary.rows.map((summaryRow) => ({
    plan: formatPlanLabel(summaryRow.benefit_plan),
    type: getPlanTypeLabel(summaryRow.benefit_plan.type),
    enrollees: summaryRow.enrollee_count,
    ...formatCsvAmounts(SUMMARY_AMOUNT_KEYS, summaryRow),
  }))
  const totalRow = {
    plan: TOTAL_LABEL,
    enrollees: summary.totals.enrollee_count,
    ...formatCsvAmounts(SUMMARY_AMOUNT_KEYS, summary.totals),
  }
  return buildCsvText(PREMIUM_SUMMARY_COLUMNS, [...csvRows, totalRow])
}

export function buildCoverageGapCsv(gaps) {
  const csvRows = gaps.rows.map((gapRow) => ({
    employee_no: gapRow.employee.employee_no,
    employee: formatEmployeeName(gapRow.employee),
    department: gapRow.employee.department ?? '',
    employment_type: getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, gapRow.employment_type),
    hire_date: gapRow.hire_date ?? '',
  }))
  return buildCsvText(COVERAGE_GAP_COLUMNS, csvRows)
}

export function buildEnrollmentReportCsvFileName(report) {
  return buildCsvFileName(ENROLLMENT_CSV_SLUG, report.as_of)
}

export function buildPremiumSummaryCsvFileName(summary) {
  return buildCsvFileName(SUMMARY_CSV_SLUG, summary.month)
}

export function buildCoverageGapCsvFileName(gaps) {
  return buildCsvFileName(GAPS_CSV_SLUG, gaps.as_of)
}

export function buildEnrollmentReportPrintItems(report) {
  if (!report) return []
  return [
    buildPrintItem('Plan', formatPlanLabel(report.benefit_plan)),
    buildPrintItem('As of', formatDisplayDate(report.as_of)),
    buildPrintItem('Rate', buildRateSummaryText(report.rate)),
  ]
}

export function buildPremiumSummaryPrintItems(summary) {
  if (!summary) return []
  return [
    buildPrintItem('Month', formatRemittanceMonth(summary.month)),
    buildPrintItem('Payroll runs', String(summary.run_count)),
  ]
}

export function buildCoverageGapPrintItems(gaps) {
  if (!gaps) return []
  return [
    buildPrintItem('Plan', formatPlanLabel(gaps.benefit_plan)),
    buildPrintItem('As of', formatDisplayDate(gaps.as_of)),
    buildPrintItem('Eligibility', formatEligibilityText(gaps.benefit_plan)),
  ]
}
