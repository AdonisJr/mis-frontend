import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { HOLIDAY_TYPE_OPTIONS } from '@/utils/holidayDisplay.js'
import { NAME_REQUIRED_MESSAGE } from '@/utils/payScheduleForm.js'

export const HOLIDAY_NAME_MAX_LENGTH = 100
export const HOLIDAY_DATE_MIN = '2000-01-01'
export const HOLIDAY_DATE_MAX = '2100-12-31'

export const HOLIDAY_NAME_TOO_LONG_MESSAGE = `Name must be ${HOLIDAY_NAME_MAX_LENGTH} characters or fewer.`
export const HOLIDAY_DATE_MESSAGE = `Enter a date from ${HOLIDAY_DATE_MIN} to ${HOLIDAY_DATE_MAX}.`
export const HOLIDAY_TYPE_MESSAGE = 'Choose a holiday type.'

const DEFAULT_TYPE = 'regular'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyHolidayForm(todayIso) {
  return { date: todayIso, name: '', type: DEFAULT_TYPE }
}

export function buildFormFromHoliday(holiday) {
  if (holiday === null || typeof holiday !== 'object') return createEmptyHolidayForm('')
  return { date: toText(holiday.date), name: toText(holiday.name), type: toText(holiday.type) }
}

function findDateErrors(holidayForm) {
  const holidayDate = toText(holidayForm?.date)
  const isInRange = holidayDate >= HOLIDAY_DATE_MIN && holidayDate <= HOLIDAY_DATE_MAX
  return isRealIsoDate(holidayDate) && isInRange ? {} : { date: [HOLIDAY_DATE_MESSAGE] }
}

function findNameErrors(holidayForm) {
  const holidayName = toText(holidayForm?.name)
  if (holidayName === '') return { name: [NAME_REQUIRED_MESSAGE] }
  return holidayName.length > HOLIDAY_NAME_MAX_LENGTH ? { name: [HOLIDAY_NAME_TOO_LONG_MESSAGE] } : {}
}

function findTypeErrors(holidayForm) {
  const isKnownType = HOLIDAY_TYPE_OPTIONS.some((option) => option.value === holidayForm?.type)
  return isKnownType ? {} : { type: [HOLIDAY_TYPE_MESSAGE] }
}

export function findHolidayFormErrors(holidayForm) {
  return { ...findDateErrors(holidayForm), ...findNameErrors(holidayForm), ...findTypeErrors(holidayForm) }
}

export function buildHolidayPayload(holidayForm) {
  return { date: toText(holidayForm.date), name: toText(holidayForm.name), type: holidayForm.type }
}
