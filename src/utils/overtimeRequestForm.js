import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import {
  DATE_INVALID_MESSAGE,
  findRequestEmployeeErrors,
  findRequestReasonErrors,
} from '@/utils/timeCorrectionForm.js'

export const OVERTIME_HOURS_MAX_CENTS = 2400
export const HOURS_MESSAGE = 'Enter hours above 0 and up to 24, with at most 2 decimals.'

const HOURS_PATTERN = /^\d{1,2}(\.\d{1,2})?$/

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyOvertimeForm(todayIso) {
  return { employee_id: '', date: todayIso, hours: '', reason: '' }
}

function isValidHours(hoursText) {
  if (!HOURS_PATTERN.test(hoursText)) return false
  const hoursCents = toCents(hoursText)
  return hoursCents !== null && hoursCents > 0 && hoursCents <= OVERTIME_HOURS_MAX_CENTS
}

export function findOvertimeFormErrors(overtimeForm) {
  const dateErrors = isRealIsoDate(toText(overtimeForm?.date)) ? {} : { date: [DATE_INVALID_MESSAGE] }
  const hoursErrors = isValidHours(toText(overtimeForm?.hours)) ? {} : { hours: [HOURS_MESSAGE] }
  return {
    ...findRequestEmployeeErrors(overtimeForm),
    ...dateErrors,
    ...hoursErrors,
    ...findRequestReasonErrors(overtimeForm),
  }
}

export function buildOvertimePayload(overtimeForm) {
  return {
    employee_id: toRecordId(overtimeForm.employee_id),
    date: toText(overtimeForm.date),
    hours: formatCentsAsAmount(toCents(toText(overtimeForm.hours))),
    reason: toText(overtimeForm.reason),
  }
}
