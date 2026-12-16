import { buildCsvFileName, buildCsvText } from '@/utils/csvExport.js'
import { formatMinutes } from '@/utils/dtrDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

const CSV_FILE_SLUG = 'timekeeping-summary'
const DATE_JOINER = '_'
const LOCKED_CHIP = Object.freeze({ label: 'Locked', colorClass: 'bg-neutral-soft text-neutral' })
const OPEN_CHIP = Object.freeze({ label: 'Open', colorClass: 'bg-success-soft text-success' })

export const SUMMARY_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'department', label: 'Department' },
  { key: 'days_worked', label: 'Days worked' },
  { key: 'absences', label: 'Absences' },
  { key: 'rest_days', label: 'Rest days' },
  { key: 'holidays', label: 'Holidays' },
  { key: 'on_leave_days', label: 'On leave' },
  { key: 'late', label: 'Late' },
  { key: 'undertime', label: 'Undertime' },
  { key: 'ot_regular', label: 'OT regular' },
  { key: 'ot_rest_day', label: 'OT rest day' },
  { key: 'ot_holiday', label: 'OT holiday' },
  { key: 'missing_out_days', label: 'Missing out-taps' },
  { key: 'status', label: 'Status' },
])

export const SUMMARY_CSV_COLUMNS = freezeEntries([
  { key: 'employee_no', label: 'Employee no.' },
  { key: 'employee', label: 'Employee' },
  { key: 'department', label: 'Department' },
  { key: 'days_worked', label: 'Days worked' },
  { key: 'absences', label: 'Absences' },
  { key: 'rest_days', label: 'Rest days' },
  { key: 'holidays', label: 'Holidays' },
  { key: 'on_leave_days', label: 'On leave' },
  { key: 'late_minutes', label: 'Late (min)' },
  { key: 'undertime_minutes', label: 'Undertime (min)' },
  { key: 'ot_regular_minutes', label: 'OT regular (min)' },
  { key: 'ot_rest_day_minutes', label: 'OT rest day (min)' },
  { key: 'ot_holiday_minutes', label: 'OT holiday (min)' },
  { key: 'missing_out_days', label: 'Missing out-taps' },
])

function toCount(countValue) {
  const countNumber = Number(countValue)
  return Number.isInteger(countNumber) ? countNumber : 0
}

function toDayCount(countValue) {
  const countNumber = Number(countValue)
  return Number.isFinite(countNumber) && countNumber >= 0 ? countNumber : 0
}

function listSummaryRows(summaryResponse) {
  return Array.isArray(summaryResponse?.rows) ? summaryResponse.rows : []
}

function buildSummaryRow(summaryRow) {
  const employee = summaryRow.employee
  const overtime = summaryRow.overtime_minutes
  return {
    key: `employee-${employee?.id}`,
    employee: formatEmployeeName(employee),
    employeeNo: employee?.employee_no ?? '',
    department: employee?.department?.name ?? NO_VALUE_LABEL,
    days_worked: toCount(summaryRow.days_worked),
    absences: toCount(summaryRow.absences),
    rest_days: toCount(summaryRow.rest_days),
    holidays: toCount(summaryRow.holidays),
    on_leave_days: toDayCount(summaryRow.on_leave_days),
    late: formatMinutes(summaryRow.late_minutes),
    undertime: formatMinutes(summaryRow.undertime_minutes),
    ot_regular: formatMinutes(overtime?.regular),
    ot_rest_day: formatMinutes(overtime?.rest_day),
    ot_holiday: formatMinutes(overtime?.holiday),
    missing_out_days: toCount(summaryRow.missing_out_days),
    statusChip: summaryRow.is_locked === true ? LOCKED_CHIP : OPEN_CHIP,
  }
}

export function buildSummaryRows(summaryResponse) {
  return listSummaryRows(summaryResponse).map(buildSummaryRow)
}

function buildSummaryCsvRow(summaryRow) {
  const employee = summaryRow.employee
  const overtime = summaryRow.overtime_minutes
  return {
    employee_no: employee?.employee_no ?? '',
    employee: formatEmployeeName(employee),
    department: employee?.department?.name ?? '',
    days_worked: toCount(summaryRow.days_worked),
    absences: toCount(summaryRow.absences),
    rest_days: toCount(summaryRow.rest_days),
    holidays: toCount(summaryRow.holidays),
    on_leave_days: toDayCount(summaryRow.on_leave_days),
    late_minutes: toCount(summaryRow.late_minutes),
    undertime_minutes: toCount(summaryRow.undertime_minutes),
    ot_regular_minutes: toCount(overtime?.regular),
    ot_rest_day_minutes: toCount(overtime?.rest_day),
    ot_holiday_minutes: toCount(overtime?.holiday),
    missing_out_days: toCount(summaryRow.missing_out_days),
  }
}

export function buildSummaryCsv(summaryResponse) {
  return buildCsvText(SUMMARY_CSV_COLUMNS, listSummaryRows(summaryResponse).map(buildSummaryCsvRow))
}

export function buildSummaryCsvFileName(period) {
  return buildCsvFileName(CSV_FILE_SLUG, `${period?.start_date}${DATE_JOINER}${period?.end_date}`)
}
