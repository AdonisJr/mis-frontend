import { REQUIRED_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { RATING_VALUES } from '@/utils/interviewDisplay.js'

export const INTERVIEWERS_MAX_LENGTH = 500
export const INTERVIEW_NOTES_MAX_LENGTH = 5000
export const RECOMMENDATION_MAX_LENGTH = 1000
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const SCHEDULE_SEPARATOR = ' '
const DATE_MESSAGE = 'Enter a valid date.'
const TIME_MESSAGE = 'Enter a time as HH:MM.'
const RATING_MESSAGE = 'Choose a rating from 1 to 5.'

export const INTERVIEW_FIELD_KEYS = Object.freeze(['scheduled_at', 'interviewers', 'notes', 'rating', 'recommendation'])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toTextOrNull(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

function isRealDate(dateText) {
  const dateParts = DATE_PATTERN.exec(dateText)
  if (dateParts === null) return false
  const [yearNumber, monthNumber, dayNumber] = dateParts.slice(1).map(Number)
  const parsedDate = new Date(Date.UTC(yearNumber, monthNumber - 1, dayNumber))
  return parsedDate.getUTCMonth() === monthNumber - 1 && parsedDate.getUTCDate() === dayNumber
}

export function createInterviewForm(todayIso) {
  return { interview_date: todayIso, interview_time: '', interviewers: '', notes: '', rating: '', recommendation: '' }
}

export function buildFormFromInterview(interview) {
  const [interviewDate = '', interviewTime = ''] = String(interview?.scheduled_at ?? '').split(SCHEDULE_SEPARATOR)
  return {
    interview_date: interviewDate,
    interview_time: interviewTime,
    interviewers: interview?.interviewers ?? '',
    notes: interview?.notes ?? '',
    rating: Number.isInteger(interview?.rating) ? String(interview.rating) : '',
    recommendation: interview?.recommendation ?? '',
  }
}

function findScheduleErrors(interviewForm) {
  const scheduleErrors = {}
  if (!isRealDate(toText(interviewForm.interview_date))) scheduleErrors.interview_date = [DATE_MESSAGE]
  if (!TIME_PATTERN.test(toText(interviewForm.interview_time))) scheduleErrors.interview_time = [TIME_MESSAGE]
  if (Object.keys(scheduleErrors).length > 0) scheduleErrors.scheduled_at = Object.values(scheduleErrors)[0]
  return scheduleErrors
}

function findTextErrors(interviewForm) {
  const textErrors = {}
  const textLimits = { interviewers: INTERVIEWERS_MAX_LENGTH, notes: INTERVIEW_NOTES_MAX_LENGTH, recommendation: RECOMMENDATION_MAX_LENGTH }
  if (toText(interviewForm.interviewers) === '') textErrors.interviewers = [REQUIRED_MESSAGE]
  for (const [fieldKey, maxLength] of Object.entries(textLimits)) {
    if (toText(interviewForm[fieldKey]).length > maxLength) textErrors[fieldKey] = [`Must be ${maxLength} characters or fewer.`]
  }
  return textErrors
}

export function findInterviewErrors(interviewForm) {
  const interviewErrors = { ...findScheduleErrors(interviewForm), ...findTextErrors(interviewForm) }
  const ratingText = toText(interviewForm.rating)
  if (ratingText !== '' && !RATING_VALUES.includes(ratingText)) interviewErrors.rating = [RATING_MESSAGE]
  return interviewErrors
}

export function buildInterviewPayload(interviewForm) {
  const ratingText = toText(interviewForm.rating)
  return {
    scheduled_at: `${toText(interviewForm.interview_date)}${SCHEDULE_SEPARATOR}${toText(interviewForm.interview_time)}`,
    interviewers: toText(interviewForm.interviewers),
    notes: toTextOrNull(interviewForm.notes),
    rating: ratingText === '' ? null : Number(ratingText),
    recommendation: toTextOrNull(interviewForm.recommendation),
  }
}
