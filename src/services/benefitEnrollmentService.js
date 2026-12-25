import http from '@/services/http.js'

const BENEFIT_PLANS_PATH = '/hr/benefit-plans'
const ENROLLMENTS_SEGMENT = '/enrollments'
const HR_EMPLOYEES_PATH = '/hr/employees'
const BENEFIT_ENROLLMENTS_SEGMENT = '/benefit-enrollments'
const BENEFIT_ENROLLMENTS_PATH = '/hr/benefit-enrollments'
const END_SEGMENT = '/end'
const INVALID_PLAN_ID_MESSAGE = 'A valid benefit plan id is required.'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_ENROLLMENT_ID_MESSAGE = 'A valid enrollment id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildPlanEnrollmentsPath(planId) {
  assertRecordId(planId, INVALID_PLAN_ID_MESSAGE)
  return `${BENEFIT_PLANS_PATH}/${planId}${ENROLLMENTS_SEGMENT}`
}

function buildEmployeeEnrollmentsPath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${BENEFIT_ENROLLMENTS_SEGMENT}`
}

function buildEnrollmentPath(enrollmentId) {
  assertRecordId(enrollmentId, INVALID_ENROLLMENT_ID_MESSAGE)
  return `${BENEFIT_ENROLLMENTS_PATH}/${enrollmentId}`
}

export async function fetchPlanEnrollments(planId, listParams) {
  const response = await http.get(buildPlanEnrollmentsPath(planId), { params: listParams })
  return response.data
}

export async function fetchEmployeeEnrollments(employeeId) {
  const response = await http.get(buildEmployeeEnrollmentsPath(employeeId))
  return response.data
}

export async function createBenefitEnrollment(employeeId, enrollmentPayload) {
  const response = await http.post(buildEmployeeEnrollmentsPath(employeeId), enrollmentPayload)
  return response.data
}

export async function endBenefitEnrollment(enrollmentId, endPayload) {
  const response = await http.put(buildEnrollmentPath(enrollmentId) + END_SEGMENT, endPayload)
  return response.data
}

export async function deleteBenefitEnrollment(enrollmentId) {
  const response = await http.delete(buildEnrollmentPath(enrollmentId))
  return response.data
}
