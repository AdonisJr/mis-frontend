import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const RATING_VALUES = Object.freeze(['1', '2', '3', '4', '5'])
const RATING_MAX = 5
const SCHEDULE_PATTERN = /^(?<date>\d{4}-\d{2}-\d{2}) (?<hour>\d{2}):(?<minute>\d{2})$/
const NOON_HOUR = 12
const HOURS_PER_HALF_DAY = 12

export const INTERVIEW_COLUMNS = Object.freeze(
  [
    { key: 'schedule', label: 'Schedule' },
    { key: 'interviewers', label: 'Interviewers' },
    { key: 'rating', label: 'Rating' },
    { key: 'recommendation', label: 'Recommendation' },
    { key: 'notes', label: 'Notes' },
  ].map((column) => Object.freeze(column)),
)

function toDisplayText(fieldValue) {
  return typeof fieldValue === 'string' && fieldValue.trim() !== '' ? fieldValue : NO_VALUE_LABEL
}

export function formatScheduleText(scheduledAt) {
  const scheduleParts = typeof scheduledAt === 'string' ? scheduledAt.match(SCHEDULE_PATTERN)?.groups : undefined
  if (!scheduleParts) return String(scheduledAt)
  const hourNumber = Number(scheduleParts.hour)
  const dayPart = hourNumber >= NOON_HOUR ? 'PM' : 'AM'
  const clockHour = hourNumber % HOURS_PER_HALF_DAY === 0 ? HOURS_PER_HALF_DAY : hourNumber % HOURS_PER_HALF_DAY
  return `${formatDisplayDate(scheduleParts.date)} ${clockHour}:${scheduleParts.minute} ${dayPart}`
}

export function buildInterviewRows(interviews) {
  if (!Array.isArray(interviews)) return []
  return interviews.map((interview) => ({
    id: interview.id,
    schedule: formatScheduleText(interview.scheduled_at),
    interviewers: toDisplayText(interview.interviewers),
    rating: Number.isInteger(interview.rating) ? `${interview.rating} / ${RATING_MAX}` : NO_VALUE_LABEL,
    recommendation: toDisplayText(interview.recommendation),
    notes: toDisplayText(interview.notes),
  }))
}

export function buildInterviewDeleteMessage(interview) {
  return `Delete the interview on ${formatScheduleText(interview?.scheduled_at)}?`
}
