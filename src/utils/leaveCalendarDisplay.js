import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { getHalfDayPortionShortLabel } from '@/utils/leaveDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const MONTH_PATTERN = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])$/
const MONTHS_PER_YEAR = 12
const DAYS_PER_WEEK = 7
const MONDAY_OFFSET = 6
const MS_PER_DAY = 86400000
const ISO_DATE_LENGTH = 10
const MONTH_TEXT_LENGTH = 7
const DAY_NUMBER_START = 8
const PART_SEPARATOR = ' · '
const MONTH_LABEL_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })

export const CALENDAR_WEEKDAY_LABELS = Object.freeze(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])

function parseMonth(monthText) {
  const monthParts = typeof monthText === 'string' ? MONTH_PATTERN.exec(monthText)?.groups : undefined
  if (!monthParts) return null
  return { year: Number(monthParts.year), month: Number(monthParts.month) }
}

function toIsoDate(utcTimestamp) {
  return new Date(utcTimestamp).toISOString().slice(0, ISO_DATE_LENGTH)
}

function countDaysSinceMonday(utcTimestamp) {
  return (new Date(utcTimestamp).getUTCDay() + MONDAY_OFFSET) % DAYS_PER_WEEK
}

export function getManilaMonth(todayIso) {
  if (typeof todayIso !== 'string' || todayIso.length < MONTH_TEXT_LENGTH) return ''
  return todayIso.slice(0, MONTH_TEXT_LENGTH)
}

export function formatMonthLabel(monthText) {
  const monthParts = parseMonth(monthText)
  if (monthParts === null) return NO_VALUE_LABEL
  return MONTH_LABEL_FORMAT.format(Date.UTC(monthParts.year, monthParts.month - 1, 1))
}

export function shiftMonth(monthText, monthStep) {
  const monthParts = parseMonth(monthText)
  if (monthParts === null) return ''
  const monthIndex = monthParts.year * MONTHS_PER_YEAR + (monthParts.month - 1) + monthStep
  const nextYear = Math.floor(monthIndex / MONTHS_PER_YEAR)
  const nextMonth = (monthIndex % MONTHS_PER_YEAR) + 1
  return `${String(nextYear).padStart(4, '0')}-${String(nextMonth).padStart(2, '0')}`
}

export function buildCalendarGridRange(monthText) {
  const monthParts = parseMonth(monthText)
  if (monthParts === null) return null
  const firstDay = Date.UTC(monthParts.year, monthParts.month - 1, 1)
  const lastDay = Date.UTC(monthParts.year, monthParts.month, 0)
  const trailingDays = DAYS_PER_WEEK - 1 - countDaysSinceMonday(lastDay)
  return {
    date_from: toIsoDate(firstDay - countDaysSinceMonday(firstDay) * MS_PER_DAY),
    date_to: toIsoDate(lastDay + trailingDays * MS_PER_DAY),
  }
}

function buildEntryText(calendarEntry) {
  const entryParts = [formatEmployeeName(calendarEntry.employee), calendarEntry.leave_type?.code ?? NO_VALUE_LABEL]
  const portionLabel = getHalfDayPortionShortLabel(calendarEntry.half_day_portion)
  if (portionLabel !== '') entryParts.push(portionLabel)
  return entryParts.join(PART_SEPARATOR)
}

function buildDayCell(calendarDay, monthText) {
  const dayEntries = Array.isArray(calendarDay.entries) ? calendarDay.entries : []
  return {
    date: calendarDay.date,
    dayNumber: Number(calendarDay.date.slice(DAY_NUMBER_START)),
    isInMonth: calendarDay.date.startsWith(monthText),
    entries: dayEntries.map((calendarEntry) => ({
      key: `entry-${calendarDay.date}-${calendarEntry.leave_request_id}`,
      text: buildEntryText(calendarEntry),
    })),
  }
}

export function buildCalendarWeeks(monthText, calendarResponse) {
  if (!Array.isArray(calendarResponse?.days)) return []
  const dayCells = calendarResponse.days.map((calendarDay) => buildDayCell(calendarDay, monthText))
  return Array.from({ length: Math.ceil(dayCells.length / DAYS_PER_WEEK) }, (_unused, weekIndex) =>
    dayCells.slice(weekIndex * DAYS_PER_WEEK, (weekIndex + 1) * DAYS_PER_WEEK),
  )
}

function hasMonthEntries(calendarDay, monthText) {
  return calendarDay.date.startsWith(monthText) && Array.isArray(calendarDay.entries) && calendarDay.entries.length > 0
}

export function hasCalendarEntries(calendarResponse, monthText) {
  if (!Array.isArray(calendarResponse?.days)) return false
  return calendarResponse.days.some((calendarDay) => hasMonthEntries(calendarDay, monthText))
}
