import { formatAttendanceTime } from '@/utils/attendanceDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

export const WORK_SCHEDULE_COLUMNS = freezeEntries([
  { key: 'name', label: 'Name' },
  { key: 'days', label: 'Work days' },
  { key: 'rest_days', label: 'Rest days' },
  { key: 'break', label: 'Break' },
  { key: 'grace', label: 'Grace' },
  { key: 'is_active', label: 'Status' },
])

export const WEEKDAY_SHORT_LABELS = Object.freeze({
  1: 'Mon',
  2: 'Tue',
  3: 'Wed',
  4: 'Thu',
  5: 'Fri',
  6: 'Sat',
  7: 'Sun',
})

export const DEFAULT_CHIP = Object.freeze({ label: 'Default', colorClass: 'bg-neutral-soft text-neutral' })

const WEEKDAY_RANGE_SEPARATOR = '–'
const TIME_RANGE_SEPARATOR = ' – '
const REST_DAY_SEPARATOR = ', '

function isSameHours(firstDay, secondDay) {
  return firstDay.start_time === secondDay.start_time && firstDay.end_time === secondDay.end_time
}

function isContinuation(dayGroup, scheduleDay) {
  const lastDay = dayGroup[dayGroup.length - 1]
  return Number(scheduleDay.weekday) === Number(lastDay.weekday) + 1 && isSameHours(lastDay, scheduleDay)
}

function groupConsecutiveDays(scheduleDays) {
  const dayGroups = []
  for (const scheduleDay of scheduleDays) {
    const lastGroup = dayGroups[dayGroups.length - 1]
    if (lastGroup !== undefined && isContinuation(lastGroup, scheduleDay)) lastGroup.push(scheduleDay)
    else dayGroups.push([scheduleDay])
  }
  return dayGroups
}

function formatDayGroup(dayGroup) {
  const firstLabel = WEEKDAY_SHORT_LABELS[dayGroup[0].weekday] ?? NO_VALUE_LABEL
  const lastDay = dayGroup[dayGroup.length - 1]
  const dayLabel = dayGroup.length === 1 ? firstLabel : firstLabel + WEEKDAY_RANGE_SEPARATOR + (WEEKDAY_SHORT_LABELS[lastDay.weekday] ?? NO_VALUE_LABEL)
  const timeText = formatAttendanceTime(lastDay.start_time) + TIME_RANGE_SEPARATOR + formatAttendanceTime(lastDay.end_time)
  return `${dayLabel} ${timeText}`
}

export function buildScheduleDayLines(schedule) {
  if (!Array.isArray(schedule?.days)) return []
  const sortedDays = [...schedule.days].sort((first, second) => Number(first.weekday) - Number(second.weekday))
  return groupConsecutiveDays(sortedDays).map(formatDayGroup)
}

export function formatRestDays(schedule) {
  if (!Array.isArray(schedule?.rest_days) || schedule.rest_days.length === 0) return NO_VALUE_LABEL
  return schedule.rest_days.map((weekday) => WEEKDAY_SHORT_LABELS[weekday] ?? NO_VALUE_LABEL).join(REST_DAY_SEPARATOR)
}

export function formatMinutesLabel(minuteValue) {
  if (minuteValue === null || minuteValue === '') return NO_VALUE_LABEL
  const minuteCount = Number(minuteValue)
  return Number.isInteger(minuteCount) && minuteCount >= 0 ? `${minuteCount} min` : NO_VALUE_LABEL
}

export function buildWorkScheduleOptions(schedules) {
  if (!Array.isArray(schedules)) return []
  return schedules
    .filter((schedule) => schedule.is_active === true)
    .map((schedule) => ({ value: String(schedule.id), label: schedule.name }))
}

export function buildWorkScheduleDeleteMessage(schedule) {
  return `Delete ${schedule?.name}? This cannot be undone.`
}
