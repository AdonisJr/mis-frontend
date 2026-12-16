import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import {
  DATE_INVALID_MESSAGE,
  findRequestEmployeeErrors,
  findRequestReasonErrors,
} from '@/utils/timeCorrectionForm.js'

export const LEAVE_SPAN_MAX_DAYS = 365
const MS_PER_DAY = 86400000

export const END_BEFORE_START_MESSAGE = 'The end date cannot be before the start date.'
export const SPAN_MESSAGE = 'A leave request can cover at most 366 days.'
export const HALF_DAY_RANGE_MESSAGE = 'A half day must start and end on the same date.'
export const CONFIRMATION_MESSAGE = 'Confirm that the employee qualifies for this leave type.'
export const LEAVE_TYPE_REQUIRED_MESSAGE = 'Choose a leave type.'

// be fills %s with the raw limit string, e.g. 105.00
export function buildMaxDaysMessage(limitText) {
  return `This leave type allows at most ${limitText} day(s) per request.`
}

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function countDaysBetween(startDate, endDate) {
  return (Date.parse(endDate) - Date.parse(startDate)) / MS_PER_DAY
}

export function canFileLeaveFor(employee, todayIso) {
  const separationDate = employee?.separation_date
  if (separationDate === null || separationDate === undefined || separationDate === '') return true
  return separationDate >= todayIso
}

export function isOverRequestLimit(dayCountResponse, leaveTypeOption) {
  const limitCents = toSignedCents(leaveTypeOption?.maxDaysPerRequest)
  const daysCents = toSignedCents(dayCountResponse?.days)
  if (limitCents === null || daysCents === null) return false
  return daysCents > limitCents
}

export function createEmptyLeaveRequestForm(employeeIdText, todayIso) {
  return {
    employee_id: toIdText(employeeIdText),
    leave_type_id: '',
    start_date: todayIso,
    end_date: todayIso,
    half_day_portion: '',
    reason: '',
    is_confirmed: false,
  }
}

export function canPickHalfDay(requestForm, leaveTypeOption) {
  const isSingleDay = requestForm?.start_date !== '' && requestForm?.start_date === requestForm?.end_date
  return isSingleDay && leaveTypeOption?.isHalfDayAllowed === true
}

export function clearUnfitPortion(requestForm, leaveTypeOption) {
  if (requestForm.half_day_portion === '' || canPickHalfDay(requestForm, leaveTypeOption)) return requestForm
  return { ...requestForm, half_day_portion: '' }
}

function findTypeErrors(requestForm) {
  return toRecordId(requestForm?.leave_type_id) === null ? { leave_type_id: [LEAVE_TYPE_REQUIRED_MESSAGE] } : {}
}

function findRangeErrors(startDate, endDate) {
  if (endDate < startDate) return { end_date: [END_BEFORE_START_MESSAGE] }
  return countDaysBetween(startDate, endDate) > LEAVE_SPAN_MAX_DAYS ? { end_date: [SPAN_MESSAGE] } : {}
}

function findDateErrors(requestForm) {
  const startDate = toText(requestForm?.start_date)
  const endDate = toText(requestForm?.end_date)
  const dateErrors = {}
  if (!isRealIsoDate(startDate)) dateErrors.start_date = [DATE_INVALID_MESSAGE]
  if (!isRealIsoDate(endDate)) dateErrors.end_date = [DATE_INVALID_MESSAGE]
  if (Object.keys(dateErrors).length > 0) return dateErrors
  return findRangeErrors(startDate, endDate)
}

function findPortionErrors(requestForm) {
  const hasPortion = toText(requestForm?.half_day_portion) !== ''
  const isRange = toText(requestForm?.start_date) !== toText(requestForm?.end_date)
  return hasPortion && isRange ? { half_day_portion: [HALF_DAY_RANGE_MESSAGE] } : {}
}

function findConfirmationErrors(requestForm, leaveTypeOption) {
  const isConfirmationNeeded = leaveTypeOption?.requiresConfirmation === true
  return isConfirmationNeeded && requestForm?.is_confirmed !== true ? { is_confirmed: [CONFIRMATION_MESSAGE] } : {}
}

export function findLeaveRequestFormErrors(requestForm, leaveTypeOption) {
  return {
    ...findRequestEmployeeErrors(requestForm),
    ...findTypeErrors(requestForm),
    ...findDateErrors(requestForm),
    ...findPortionErrors(requestForm),
    ...findRequestReasonErrors(requestForm),
    ...findConfirmationErrors(requestForm, leaveTypeOption),
  }
}

export function buildLeaveRequestPayload(requestForm) {
  const portionText = toText(requestForm.half_day_portion)
  return {
    employee_id: toRecordId(requestForm.employee_id),
    leave_type_id: toRecordId(requestForm.leave_type_id),
    start_date: toText(requestForm.start_date),
    end_date: toText(requestForm.end_date),
    half_day_portion: portionText === '' ? null : portionText,
    reason: toText(requestForm.reason),
    is_confirmed: requestForm.is_confirmed === true,
  }
}

export function buildDayCountParams(requestForm) {
  const employeeId = toRecordId(requestForm?.employee_id)
  const startDate = toText(requestForm?.start_date)
  const endDate = toText(requestForm?.end_date)
  if (employeeId === null || !isRealIsoDate(startDate) || !isRealIsoDate(endDate)) return null
  if (endDate < startDate) return null
  const dayCountParams = { employee_id: employeeId, start_date: startDate, end_date: endDate }
  const portionText = toText(requestForm.half_day_portion)
  if (portionText !== '') dayCountParams.half_day_portion = portionText
  return dayCountParams
}
