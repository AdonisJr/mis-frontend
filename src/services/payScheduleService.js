import http from '@/services/http.js'

const PAY_SCHEDULES_PATH = '/hr/pay-schedules'
const PAY_PERIODS_PATH = '/hr/pay-periods'
const HR_EMPLOYEES_PATH = '/hr/employees'
const PERIODS_SEGMENT = '/periods'
const PAY_SCHEDULES_SEGMENT = '/pay-schedules'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_SCHEDULE_ID_MESSAGE = 'A valid pay schedule id is required.'
const INVALID_PERIOD_ID_MESSAGE = 'A valid pay period id is required.'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildSchedulePath(scheduleId) {
  assertRecordId(scheduleId, INVALID_SCHEDULE_ID_MESSAGE)
  return `${PAY_SCHEDULES_PATH}/${scheduleId}`
}

function buildEmployeeSchedulesPath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${PAY_SCHEDULES_SEGMENT}`
}

export async function fetchPaySchedules(scheduleListParams) {
  const response = await http.get(PAY_SCHEDULES_PATH, { params: scheduleListParams })
  return response.data
}

export async function createPaySchedule(schedulePayload) {
  const response = await http.post(PAY_SCHEDULES_PATH, schedulePayload)
  return response.data
}

export async function updatePaySchedule(scheduleId, schedulePayload) {
  const response = await http.put(buildSchedulePath(scheduleId), schedulePayload)
  return response.data
}

export async function deactivatePaySchedule(scheduleId) {
  const response = await http.put(buildSchedulePath(scheduleId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivatePaySchedule(scheduleId) {
  const response = await http.put(buildSchedulePath(scheduleId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deletePaySchedule(scheduleId) {
  const response = await http.delete(buildSchedulePath(scheduleId))
  return response.data
}

export async function fetchPayPeriods(scheduleId, periodParams) {
  const response = await http.get(buildSchedulePath(scheduleId) + PERIODS_SEGMENT, { params: periodParams })
  return response.data
}

export async function generatePayPeriods(scheduleId, generatePayload) {
  const response = await http.post(buildSchedulePath(scheduleId) + PERIODS_SEGMENT, generatePayload)
  return response.data
}

export async function deletePayPeriod(periodId) {
  assertRecordId(periodId, INVALID_PERIOD_ID_MESSAGE)
  const response = await http.delete(`${PAY_PERIODS_PATH}/${periodId}`)
  return response.data
}

export async function fetchEmployeePaySchedules(employeeId) {
  const response = await http.get(buildEmployeeSchedulesPath(employeeId))
  return response.data
}

export async function assignEmployeePaySchedule(employeeId, assignmentPayload) {
  const response = await http.post(buildEmployeeSchedulesPath(employeeId), assignmentPayload)
  return response.data
}
