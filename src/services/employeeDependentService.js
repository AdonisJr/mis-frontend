import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const DEPENDENTS_SEGMENT = '/dependents'
const DEPENDENTS_PATH = '/hr/employee-dependents'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_DEPENDENT_ID_MESSAGE = 'A valid dependent id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildEmployeeDependentsPath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${DEPENDENTS_SEGMENT}`
}

function buildDependentPath(dependentId) {
  assertRecordId(dependentId, INVALID_DEPENDENT_ID_MESSAGE)
  return `${DEPENDENTS_PATH}/${dependentId}`
}

export async function fetchEmployeeDependents(employeeId) {
  const response = await http.get(buildEmployeeDependentsPath(employeeId))
  return response.data
}

export async function createEmployeeDependent(employeeId, dependentPayload) {
  const response = await http.post(buildEmployeeDependentsPath(employeeId), dependentPayload)
  return response.data
}

export async function updateEmployeeDependent(dependentId, dependentPayload) {
  const response = await http.put(buildDependentPath(dependentId), dependentPayload)
  return response.data
}

export async function deleteEmployeeDependent(dependentId) {
  const response = await http.delete(buildDependentPath(dependentId))
  return response.data
}
