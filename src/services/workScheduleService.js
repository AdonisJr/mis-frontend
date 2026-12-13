import http from '@/services/http.js'

const WORK_SCHEDULES_PATH = '/hr/work-schedules'
const HR_EMPLOYEES_PATH = '/hr/employees'
const WORK_SCHEDULES_SEGMENT = '/work-schedules'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_SCHEDULE_ID_MESSAGE = 'A valid work schedule id is required.'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildSchedulePath(scheduleId) {
  assertRecordId(scheduleId, INVALID_SCHEDULE_ID_MESSAGE)
  return `${WORK_SCHEDULES_PATH}/${scheduleId}`
}

function buildEmployeeSchedulesPath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${WORK_SCHEDULES_SEGMENT}`
}

export async function fetchWorkSchedules(scheduleListParams) {
  const response = await http.get(WORK_SCHEDULES_PATH, { params: scheduleListParams })
  return response.data
}

export async function createWorkSchedule(schedulePayload) {
  const response = await http.post(WORK_SCHEDULES_PATH, schedulePayload)
  return response.data
}

export async function updateWorkSchedule(scheduleId, schedulePayload) {
  const response = await http.put(buildSchedulePath(scheduleId), schedulePayload)
  return response.data
}

export async function deactivateWorkSchedule(scheduleId) {
  const response = await http.put(buildSchedulePath(scheduleId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivateWorkSchedule(scheduleId) {
  const response = await http.put(buildSchedulePath(scheduleId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deleteWorkSchedule(scheduleId) {
  const response = await http.delete(buildSchedulePath(scheduleId))
  return response.data
}

export async function fetchEmployeeWorkSchedules(employeeId) {
  const response = await http.get(buildEmployeeSchedulesPath(employeeId))
  return response.data
}

export async function assignEmployeeWorkSchedule(employeeId, assignmentPayload) {
  const response = await http.post(buildEmployeeSchedulesPath(employeeId), assignmentPayload)
  return response.data
}
