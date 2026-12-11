import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const RATE_CHANGES_SEGMENT = '/rate-changes'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'

function buildRateChangesPath(employeeId) {
  if (!Number.isInteger(employeeId) || employeeId <= 0) throw new Error(INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${RATE_CHANGES_SEGMENT}`
}

export async function fetchRateChanges(employeeId) {
  const response = await http.get(buildRateChangesPath(employeeId))
  return response.data
}

export async function createRateChange(employeeId, rateChangePayload) {
  const response = await http.post(buildRateChangesPath(employeeId), rateChangePayload)
  return response.data
}
