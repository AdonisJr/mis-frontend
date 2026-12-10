import { formatAttendanceTime } from '@/utils/attendanceDisplay.js'
import { extractFirstName } from '@/utils/userDisplay.js'

const MORNING_GREETING = 'Good morning'
const AFTERNOON_GREETING = 'Good afternoon'
const EVENING_GREETING = 'Good evening'
const AFTERNOON_START_HOUR = 12
const EVENING_START_HOUR = 18
const BANNER_DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

export function getTimeOfDayGreeting(date) {
  const hourOfDay = date.getHours()
  if (hourOfDay >= EVENING_START_HOUR) return EVENING_GREETING
  if (hourOfDay >= AFTERNOON_START_HOUR) return AFTERNOON_GREETING
  return MORNING_GREETING
}

export function buildWelcomeGreeting(fullName, date) {
  const greeting = getTimeOfDayGreeting(date)
  const firstName = extractFirstName(fullName)
  if (firstName === '') return greeting
  return `${greeting}, ${firstName}`
}

export function formatBannerDate(date) {
  return BANNER_DATE_FORMAT.format(date)
}

export function formatLastUpdatedLabel(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return ''
  return `Last updated ${formatAttendanceTime(date.toISOString())}`
}
