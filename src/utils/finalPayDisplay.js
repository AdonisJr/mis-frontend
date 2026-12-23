import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { buildHrEmployeeListParams } from '@/utils/hrEmployeeSearch.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { getRunStatusChip } from '@/utils/payrollRunDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatDateOrDash } from '@/utils/thirteenthMonthDisplay.js'

export const FINAL_PAY_WARNING_DAYS = 7
// mirrors be PayrollRun::LOCKING_STATUSES
export const RELEASED_RUN_STATUSES = Object.freeze(['approved', 'posted', 'paid'])
export const LOAN_CLEARANCE_NOTE =
  'Loans are collected up to the final net pay. Any rest stays on the loan for HR to settle outside payroll.'

export const FINAL_PAY_LIST_COLUMNS = Object.freeze(
  [
    { key: 'employee_no', label: 'Employee no.' },
    { key: 'name', label: 'Name' },
    { key: 'department', label: 'Department' },
    { key: 'position', label: 'Position' },
  ].map(Object.freeze),
)

const SEPARATED_STATUS_PARAM = 'separated'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const RELEASED_CHIP = Object.freeze({ label: 'Released', colorClass: 'bg-success-soft text-success' })
const UNKNOWN_DUE_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })
const NOT_CREATED_TEXT = 'Not created'
const NOT_APPROVED_SUFFIX = ' (not approved)'
const DETAIL_SEPARATOR = ' · '

function formatDayCount(dayCount) {
  return dayCount === 1 ? '1 day' : `${dayCount} days`
}

function buildDueChip(label, colorClass) {
  return { label, colorClass }
}

export function getFinalPayDueChip(finalPay) {
  if (RELEASED_RUN_STATUSES.includes(finalPay?.final_pay_run?.status)) return RELEASED_CHIP
  const daysRemaining = finalPay?.days_remaining
  if (!Number.isInteger(daysRemaining)) return UNKNOWN_DUE_CHIP
  if (finalPay.is_overdue === true) return buildDueChip(`Overdue by ${formatDayCount(-daysRemaining)}`, 'bg-danger-soft text-danger')
  if (daysRemaining < 0) return UNKNOWN_DUE_CHIP
  if (daysRemaining === 0) return buildDueChip('Due today', WARNING_CHIP_CLASS)
  const colorClass = daysRemaining <= FINAL_PAY_WARNING_DAYS ? WARNING_CHIP_CLASS : NEUTRAL_CHIP_CLASS
  return buildDueChip(`${formatDayCount(daysRemaining)} left`, colorClass)
}

function buildFinalPayRunText(finalPayRun) {
  if (finalPayRun === null || finalPayRun === undefined) return NOT_CREATED_TEXT
  if (typeof finalPayRun.run_number === 'string' && finalPayRun.run_number !== '') return finalPayRun.run_number
  return getRunStatusChip(finalPayRun.status).label + NOT_APPROVED_SUFFIX
}

export function buildFinalPayInfoItems(finalPay) {
  if (finalPay === null || typeof finalPay !== 'object') return []
  return [
    { key: 'separation_date', label: 'Separation date', text: formatDateOrDash(finalPay.separation_date) },
    { key: 'due_date', label: 'Due date (30 days)', text: formatDateOrDash(finalPay.due_date) },
    { key: 'salary_paid_through', label: 'Salary paid through', text: formatDateOrDash(finalPay.salary_paid_through) },
    { key: 'open_carried_days', label: 'Open carried days', text: String(finalPay.open_carried_days ?? NO_VALUE_LABEL) },
    { key: 'open_deferral_total', label: 'Open deferred deductions', text: formatLedgerAmount(finalPay.open_deferral_total) },
    { key: 'final_pay_run', label: 'Final pay run', text: buildFinalPayRunText(finalPay.final_pay_run) },
  ]
}

export function canCreateFinalPayRun(finalPay) {
  return finalPay?.final_pay_run === null
}

function buildThirteenthMonthSection(thirteenthMonth) {
  return {
    key: 'thirteenth',
    title: '13th month',
    rows: [
      { key: 'entitlement', name: 'Entitlement', detail: '', amountText: formatLedgerAmount(thirteenthMonth?.entitlement) },
      { key: 'paid_to_date', name: 'Paid to date', detail: '', amountText: formatLedgerAmount(thirteenthMonth?.paid_to_date) },
      {
        key: 'due',
        name: 'Due',
        detail: `Exempt ${formatLedgerAmount(thirteenthMonth?.exempt)}${DETAIL_SEPARATOR}Taxable ${formatLedgerAmount(thirteenthMonth?.taxable)}`,
        amountText: formatLedgerAmount(thirteenthMonth?.due),
      },
    ],
  }
}

function buildLeaveRow(leaveConversion) {
  const hasRate = leaveConversion.daily_rate !== null && leaveConversion.daily_rate !== undefined
  const daysText = `${leaveConversion.days} days`
  return {
    key: `leave-${leaveConversion.leave_type?.id}`,
    name: leaveConversion.leave_type?.name ?? NO_VALUE_LABEL,
    detail: hasRate ? `${daysText} × ${formatPeso(leaveConversion.daily_rate)}` : daysText,
    amountText: hasRate ? formatLedgerAmount(leaveConversion.amount) : NO_VALUE_LABEL,
  }
}

function buildLoanRow(loan) {
  return {
    key: `loan-${loan.id}`,
    name: loan.pay_item_type?.name ?? NO_VALUE_LABEL,
    detail: `Loan balance ${formatPeso(loan.balance)}`,
    amountText: formatLedgerAmount(loan.available_balance),
  }
}

export function buildFinalPaySections(finalPay) {
  const leaveRows = Array.isArray(finalPay?.leave_conversions) ? finalPay.leave_conversions.map(buildLeaveRow) : []
  const loanRows = Array.isArray(finalPay?.loans) ? finalPay.loans.map(buildLoanRow) : []
  const sections = [buildThirteenthMonthSection(finalPay?.thirteenth_month)]
  if (leaveRows.length > 0) sections.push({ key: 'leave', title: 'Leave conversion', rows: leaveRows })
  if (loanRows.length > 0) sections.push({ key: 'loans', title: 'Loan clearance', rows: loanRows })
  return sections
}

export function buildSeparatedEmployeeParams(listFilters) {
  return { ...buildHrEmployeeListParams(listFilters), status: SEPARATED_STATUS_PARAM }
}

export function buildSeparatedEmployeeRows(employees) {
  if (!Array.isArray(employees)) return []
  return employees.map((employee) => ({
    key: `employee-${employee.id}`,
    id: employee.id,
    employeeNo: employee.employee_no,
    nameText: formatEmployeeName(employee),
    departmentText: employee.department?.name ?? NO_VALUE_LABEL,
    positionText: employee.position?.title ?? NO_VALUE_LABEL,
  }))
}
