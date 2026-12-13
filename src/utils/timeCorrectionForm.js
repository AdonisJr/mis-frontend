import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { TIME_FORMAT_MESSAGE, TIME_PATTERN } from '@/utils/workScheduleForm.js'

export const CORRECTION_REASON_MAX_LENGTH = 500
export const EMPLOYEE_REQUIRED_MESSAGE = 'Choose an employee.'
export const DATE_INVALID_MESSAGE = 'Enter a valid date.'
export const REASON_REQUIRED_MESSAGE = 'Reason is required.'
export const REASON_TOO_LONG_MESSAGE = `Reason must be ${CORRECTION_REASON_MAX_LENGTH} characters or fewer.`
export const TIME_OUT_MESSAGE = 'The time out must be after the time in.'
export const TIME_REQUIRED_MESSAGE = 'Enter a time in or a time out.'
export const FUTURE_DATE_MESSAGE = 'The date cannot be after today.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyCorrectionForm(todayIso) {
  return { employee_id: '', date: todayIso, time_in: '', time_out: '', reason: '' }
}

export function findRequestEmployeeErrors(requestForm) {
  return toRecordId(requestForm?.employee_id) === null ? { employee_id: [EMPLOYEE_REQUIRED_MESSAGE] } : {}
}

export function findRequestReasonErrors(requestForm) {
  const reasonText = toText(requestForm?.reason)
  if (reasonText === '') return { reason: [REASON_REQUIRED_MESSAGE] }
  return reasonText.length > CORRECTION_REASON_MAX_LENGTH ? { reason: [REASON_TOO_LONG_MESSAGE] } : {}
}

function findDateErrors(correctionForm, todayIso) {
  const correctionDate = toText(correctionForm?.date)
  if (!isRealIsoDate(correctionDate)) return { date: [DATE_INVALID_MESSAGE] }
  return correctionDate > todayIso ? { date: [FUTURE_DATE_MESSAGE] } : {}
}

function findFilledTimeErrors(timeIn, timeOut) {
  if (timeIn !== '' && !TIME_PATTERN.test(timeIn)) return { time_in: [TIME_FORMAT_MESSAGE] }
  if (timeOut !== '' && !TIME_PATTERN.test(timeOut)) return { time_out: [TIME_FORMAT_MESSAGE] }
  const hasBothTimes = timeIn !== '' && timeOut !== ''
  return hasBothTimes && timeOut <= timeIn ? { time_out: [TIME_OUT_MESSAGE] } : {}
}

function findTimeErrors(correctionForm) {
  const timeIn = toText(correctionForm?.time_in)
  const timeOut = toText(correctionForm?.time_out)
  if (timeIn === '' && timeOut === '') return { time_in: [TIME_REQUIRED_MESSAGE] }
  return findFilledTimeErrors(timeIn, timeOut)
}

export function findCorrectionFormErrors(correctionForm, todayIso) {
  return {
    ...findRequestEmployeeErrors(correctionForm),
    ...findDateErrors(correctionForm, todayIso),
    ...findTimeErrors(correctionForm),
    ...findRequestReasonErrors(correctionForm),
  }
}

function toNullableTime(timeValue) {
  const timeText = toText(timeValue)
  return timeText === '' ? null : timeText
}

export function buildCorrectionPayload(correctionForm) {
  return {
    employee_id: toRecordId(correctionForm.employee_id),
    date: toText(correctionForm.date),
    time_in: toNullableTime(correctionForm.time_in),
    time_out: toNullableTime(correctionForm.time_out),
    reason: toText(correctionForm.reason),
  }
}
