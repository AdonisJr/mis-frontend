import http from '@/services/http.js'

const HOLIDAYS_PATH = '/hr/holidays'
const INVALID_HOLIDAY_ID_MESSAGE = 'A valid holiday id is required.'

function buildHolidayPath(holidayId) {
  if (!Number.isInteger(holidayId) || holidayId <= 0) throw new Error(INVALID_HOLIDAY_ID_MESSAGE)
  return `${HOLIDAYS_PATH}/${holidayId}`
}

export async function fetchHolidays(holidayListParams) {
  const response = await http.get(HOLIDAYS_PATH, { params: holidayListParams })
  return response.data
}

export async function createHoliday(holidayPayload) {
  const response = await http.post(HOLIDAYS_PATH, holidayPayload)
  return response.data
}

export async function updateHoliday(holidayId, holidayPayload) {
  const response = await http.put(buildHolidayPath(holidayId), holidayPayload)
  return response.data
}

export async function deleteHoliday(holidayId) {
  const response = await http.delete(buildHolidayPath(holidayId))
  return response.data
}
