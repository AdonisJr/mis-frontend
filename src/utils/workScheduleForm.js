import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import {
  EFFECTIVE_DATE_INVALID_MESSAGE,
  EFFECTIVE_DATE_ORDER_MESSAGE,
  NAME_REQUIRED_MESSAGE,
} from '@/utils/payScheduleForm.js'
import { toRecordId } from '@/utils/sectionForm.js'

export const WORK_SCHEDULE_NAME_MAX_LENGTH = 100
export const BREAK_MINUTES_MAX = 240
export const GRACE_MINUTES_MAX = 120

export const NAME_TOO_LONG_MESSAGE = `Name must be ${WORK_SCHEDULE_NAME_MAX_LENGTH} characters or fewer.`
export const BREAK_MESSAGE = `Enter whole minutes from 0 to ${BREAK_MINUTES_MAX}.`
export const GRACE_MESSAGE = `Enter whole minutes from 0 to ${GRACE_MINUTES_MAX}.`
export const END_TIME_MESSAGE = 'The end time must be after the start time.'
export const WORKDAY_REQUIRED_MESSAGE = 'Choose at least one workday.'
export const TIME_FORMAT_MESSAGE = 'Enter a time as HH:MM.'
export const SCHEDULE_REQUIRED_MESSAGE = 'Choose a work schedule.'

const DEFAULT_BREAK_MINUTES = '60'
const DEFAULT_GRACE_MINUTES = '15'
const DEFAULT_START_TIME = '07:30'
const DEFAULT_END_TIME = '16:30'
const LAST_DEFAULT_WORKDAY = 5
const WEEKDAY_COUNT = 7
const WHOLE_NUMBER_PATTERN = /^\d+$/
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const SERVER_DAY_ERROR_PATTERN = /^days\.(\d+)\.(start_time|end_time|weekday)$/
const DAYS_ERROR_KEY = 'days'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toWholeNumber(fieldValue) {
  const numberText = toText(fieldValue)
  return WHOLE_NUMBER_PATTERN.test(numberText) ? Number(numberText) : null
}

function buildDayRow(weekdayNumber) {
  return {
    weekday: String(weekdayNumber),
    isWorkday: weekdayNumber <= LAST_DEFAULT_WORKDAY,
    start_time: DEFAULT_START_TIME,
    end_time: DEFAULT_END_TIME,
  }
}

function buildDayRows() {
  return Array.from({ length: WEEKDAY_COUNT }, (_unused, index) => buildDayRow(index + 1))
}

export function createEmptyWorkScheduleForm() {
  return {
    name: '',
    break_minutes: DEFAULT_BREAK_MINUTES,
    grace_minutes: DEFAULT_GRACE_MINUTES,
    days: buildDayRows(),
  }
}

function applyScheduleDay(dayRow, scheduleDays) {
  const scheduleDay = scheduleDays.find((day) => String(day.weekday) === dayRow.weekday)
  if (scheduleDay === undefined) return { ...dayRow, isWorkday: false }
  return { ...dayRow, isWorkday: true, start_time: scheduleDay.start_time, end_time: scheduleDay.end_time }
}

export function buildFormFromWorkSchedule(schedule) {
  if (schedule === null || typeof schedule !== 'object') return createEmptyWorkScheduleForm()
  const scheduleDays = Array.isArray(schedule.days) ? schedule.days : []
  return {
    name: toText(schedule.name),
    break_minutes: toText(schedule.break_minutes),
    grace_minutes: toText(schedule.grace_minutes),
    days: buildDayRows().map((dayRow) => applyScheduleDay(dayRow, scheduleDays)),
  }
}

function findNameErrors(scheduleForm) {
  const scheduleName = toText(scheduleForm?.name)
  if (scheduleName === '') return { name: [NAME_REQUIRED_MESSAGE] }
  return scheduleName.length > WORK_SCHEDULE_NAME_MAX_LENGTH ? { name: [NAME_TOO_LONG_MESSAGE] } : {}
}

function isMinuteInRange(minuteValue, maximum) {
  const minuteCount = toWholeNumber(minuteValue)
  return minuteCount !== null && minuteCount <= maximum
}

function findMinuteErrors(scheduleForm) {
  const minuteErrors = {}
  if (!isMinuteInRange(scheduleForm?.break_minutes, BREAK_MINUTES_MAX)) minuteErrors.break_minutes = [BREAK_MESSAGE]
  if (!isMinuteInRange(scheduleForm?.grace_minutes, GRACE_MINUTES_MAX)) minuteErrors.grace_minutes = [GRACE_MESSAGE]
  return minuteErrors
}

function listWorkdayRows(scheduleForm) {
  const dayRows = Array.isArray(scheduleForm?.days) ? scheduleForm.days : []
  return dayRows.filter((dayRow) => dayRow.isWorkday === true).sort((first, second) => Number(first.weekday) - Number(second.weekday))
}

function findDayTimeErrors(dayRow) {
  const startTime = toText(dayRow.start_time)
  const endTime = toText(dayRow.end_time)
  const startKey = `day_${dayRow.weekday}_start_time`
  const endKey = `day_${dayRow.weekday}_end_time`
  if (!TIME_PATTERN.test(startTime)) return { [startKey]: [TIME_FORMAT_MESSAGE] }
  if (!TIME_PATTERN.test(endTime)) return { [endKey]: [TIME_FORMAT_MESSAGE] }
  return endTime > startTime ? {} : { [endKey]: [END_TIME_MESSAGE] }
}

function findDayErrors(scheduleForm) {
  const workdayRows = listWorkdayRows(scheduleForm)
  if (workdayRows.length === 0) return { [DAYS_ERROR_KEY]: [WORKDAY_REQUIRED_MESSAGE] }
  return Object.assign({}, ...workdayRows.map(findDayTimeErrors))
}

export function findWorkScheduleFormErrors(scheduleForm) {
  return { ...findNameErrors(scheduleForm), ...findMinuteErrors(scheduleForm), ...findDayErrors(scheduleForm) }
}

export function buildWorkSchedulePayload(scheduleForm) {
  return {
    name: toText(scheduleForm.name),
    break_minutes: toWholeNumber(scheduleForm.break_minutes),
    grace_minutes: toWholeNumber(scheduleForm.grace_minutes),
    days: listWorkdayRows(scheduleForm).map((dayRow) => ({
      weekday: Number(dayRow.weekday),
      start_time: toText(dayRow.start_time),
      end_time: toText(dayRow.end_time),
    })),
  }
}

function mapServerErrorKey(errorKey, workdayRows) {
  const dayMatch = SERVER_DAY_ERROR_PATTERN.exec(errorKey)
  if (dayMatch === null) return errorKey
  const workdayRow = workdayRows[Number(dayMatch[1])]
  if (workdayRow === undefined || dayMatch[2] === 'weekday') return DAYS_ERROR_KEY
  return `day_${workdayRow.weekday}_${dayMatch[2]}`
}

// be keys days.<payloadIndex>.<field> count only the checked rows, so they are mapped back to the weekday row
export function mapServerScheduleErrors(serverErrors, scheduleForm) {
  const workdayRows = listWorkdayRows(scheduleForm)
  const mappedErrors = {}
  for (const [errorKey, messages] of Object.entries(serverErrors ?? {})) {
    mappedErrors[mapServerErrorKey(errorKey, workdayRows)] = messages
  }
  return mappedErrors
}

export function createWorkScheduleAssignmentForm(todayIso) {
  return { work_schedule_id: '', effective_from: todayIso }
}

function findAssignmentDateErrors(assignmentForm, latestEffectiveFrom) {
  const effectiveFrom = toText(assignmentForm?.effective_from)
  if (!isRealIsoDate(effectiveFrom)) return { effective_from: [EFFECTIVE_DATE_INVALID_MESSAGE] }
  const isAfterLatest = !latestEffectiveFrom || effectiveFrom > latestEffectiveFrom
  return isAfterLatest ? {} : { effective_from: [EFFECTIVE_DATE_ORDER_MESSAGE] }
}

export function findWorkScheduleAssignmentErrors(assignmentForm, latestEffectiveFrom) {
  const scheduleErrors = toRecordId(assignmentForm?.work_schedule_id) === null ? { work_schedule_id: [SCHEDULE_REQUIRED_MESSAGE] } : {}
  return { ...scheduleErrors, ...findAssignmentDateErrors(assignmentForm, latestEffectiveFrom) }
}

export function buildWorkScheduleAssignmentPayload(assignmentForm) {
  return {
    work_schedule_id: toRecordId(assignmentForm.work_schedule_id),
    effective_from: toText(assignmentForm.effective_from),
  }
}
