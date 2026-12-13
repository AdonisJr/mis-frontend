import { formatAttendanceTime } from '@/utils/attendanceDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { formatPeriodRange, getPeriodStatusChip } from '@/utils/payPeriodDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const MINUTES_PER_HOUR = 60
const PERIOD_STATUS_OPEN = 'open'
const TIME_RANGE_SEPARATOR = ' – '
const OPTION_SEPARATOR = ' · '
const INACTIVE_SUFFIX = ' (inactive)'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const DANGER_CHIP_CLASS = 'bg-danger-soft text-danger'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const DTR_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

// mirrors be EmployeeDailyRecord::STATUSES
export const DAILY_RECORD_STATUS_CHIPS = Object.freeze({
  present: Object.freeze({ label: 'Present', colorClass: SUCCESS_CHIP_CLASS }),
  absent: Object.freeze({ label: 'Absent', colorClass: DANGER_CHIP_CLASS }),
  on_leave: Object.freeze({ label: 'On leave', colorClass: NEUTRAL_CHIP_CLASS }),
  holiday: Object.freeze({ label: 'Holiday', colorClass: NEUTRAL_CHIP_CLASS }),
  rest_day: Object.freeze({ label: 'Rest day', colorClass: NEUTRAL_CHIP_CLASS }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })

export function getDailyRecordStatusChip(status) {
  return DAILY_RECORD_STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

export function formatMinutes(minuteValue) {
  const minuteCount = Number(minuteValue)
  if (minuteValue === null || minuteValue === '' || !Number.isInteger(minuteCount) || minuteCount < 0) return NO_VALUE_LABEL
  const minutePart = String(minuteCount % MINUTES_PER_HOUR).padStart(2, '0')
  return `${Math.floor(minuteCount / MINUTES_PER_HOUR)}:${minutePart}`
}

function isPositiveMinutes(minuteValue) {
  return Number(minuteValue) > 0
}

function buildFlagChip(label, colorClass) {
  return { label, colorClass }
}

function buildMinuteFlagChips(record) {
  const flagChips = []
  if (isPositiveMinutes(record.late_minutes)) {
    flagChips.push(buildFlagChip(`Late ${formatMinutes(record.late_minutes)}`, WARNING_CHIP_CLASS))
  }
  if (isPositiveMinutes(record.undertime_minutes)) {
    flagChips.push(buildFlagChip(`Undertime ${formatMinutes(record.undertime_minutes)}`, WARNING_CHIP_CLASS))
  }
  if (isPositiveMinutes(record.overtime_minutes)) {
    flagChips.push(buildFlagChip(`OT ${formatMinutes(record.overtime_minutes)}`, SUCCESS_CHIP_CLASS))
  }
  return flagChips
}

function buildStateFlagChips(record) {
  const flagChips = []
  if (record.is_missing_out === true) flagChips.push(buildFlagChip('No out-tap', DANGER_CHIP_CLASS))
  if (record.is_early_in === true) flagChips.push(buildFlagChip('Early in', NEUTRAL_CHIP_CLASS))
  if (record.is_cross_midnight === true) flagChips.push(buildFlagChip('Cross-midnight', WARNING_CHIP_CLASS))
  if (record.is_corrected === true) flagChips.push(buildFlagChip('Corrected', NEUTRAL_CHIP_CLASS))
  if (record.is_locked === true) flagChips.push(buildFlagChip('Locked', NEUTRAL_CHIP_CLASS))
  return flagChips
}

export function buildDailyRecordFlagChips(record) {
  if (record === null || typeof record !== 'object') return []
  return [...buildMinuteFlagChips(record), ...buildStateFlagChips(record)]
}

export function formatDtrDateLabel(isoDate) {
  if (typeof isoDate !== 'string' || !ISO_DATE_PATTERN.test(isoDate)) return NO_VALUE_LABEL
  const timestamp = Date.parse(`${isoDate}T00:00:00Z`)
  return Number.isNaN(timestamp) ? NO_VALUE_LABEL : DTR_DATE_FORMAT.format(timestamp)
}

export function buildDtrColumns(dates) {
  const dateColumns = Array.isArray(dates) ? dates.map((isoDate) => ({ key: isoDate, label: formatDtrDateLabel(isoDate) })) : []
  return [{ key: 'employee', label: 'Employee' }, ...dateColumns]
}

function formatTimeText(record) {
  if (record.first_in === null || record.first_in === undefined) return NO_VALUE_LABEL
  return formatAttendanceTime(record.first_in) + TIME_RANGE_SEPARATOR + formatAttendanceTime(record.last_out)
}

export function buildDtrCell(record) {
  if (record === null || typeof record !== 'object') return null
  return {
    statusChip: getDailyRecordStatusChip(record.status),
    timeText: formatTimeText(record),
    flagChips: buildDailyRecordFlagChips(record),
  }
}

function buildCellMap(records) {
  const cellsByDate = {}
  for (const record of Array.isArray(records) ? records : []) cellsByDate[record.date] = buildDtrCell(record)
  return cellsByDate
}

function buildDtrRow(employeeEntry) {
  const employee = employeeEntry?.employee
  return {
    key: `employee-${employee?.id}`,
    employeeText: formatEmployeeName(employee),
    employeeNo: employee?.employee_no ?? '',
    departmentText: employee?.department?.name ?? NO_VALUE_LABEL,
    cells: buildCellMap(employeeEntry?.records),
  }
}

export function buildDtrRows(dailyRecordResponse) {
  const employeeEntries = dailyRecordResponse?.employees
  if (!Array.isArray(employeeEntries)) return []
  return employeeEntries.map(buildDtrRow)
}

export function buildPeriodOptions(periods) {
  if (!Array.isArray(periods)) return []
  return periods.map((period) => ({
    value: String(period.id),
    label: formatPeriodRange(period) + OPTION_SEPARATOR + getPeriodStatusChip(period.status).label,
  }))
}

function findLastStartedPeriod(periods, todayIso) {
  let lastStarted = null
  for (const period of periods) {
    if (period.start_date <= todayIso && (lastStarted === null || period.start_date > lastStarted.start_date)) {
      lastStarted = period
    }
  }
  return lastStarted
}

export function findPeriodOn(periods, todayIso) {
  if (!Array.isArray(periods) || periods.length === 0) return null
  const coveringPeriod = periods.find((period) => period.start_date <= todayIso && todayIso <= period.end_date)
  return coveringPeriod ?? findLastStartedPeriod(periods, todayIso) ?? periods[0]
}

export function isLockedPeriod(period) {
  if (period === null || typeof period !== 'object') return false
  return period.status !== PERIOD_STATUS_OPEN
}

export function buildPaySchedulePickerOptions(schedules) {
  if (!Array.isArray(schedules)) return []
  return schedules.map((schedule) => ({
    value: String(schedule.id),
    label: schedule.is_active === false ? `${schedule.name}${INACTIVE_SUFFIX}` : schedule.name,
  }))
}
