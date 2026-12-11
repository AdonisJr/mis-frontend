import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const LOANS_PATH = '/hr/loans'
const LOANS_SEGMENT = '/loans'
const CANCEL_SEGMENT = '/cancel'
const ADJUSTMENTS_SEGMENT = '/adjustments'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_LOAN_ID_MESSAGE = 'A valid loan id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildEmployeeLoansPath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${LOANS_SEGMENT}`
}

function buildLoanPath(loanId) {
  assertRecordId(loanId, INVALID_LOAN_ID_MESSAGE)
  return `${LOANS_PATH}/${loanId}`
}

export async function fetchEmployeeLoans(employeeId) {
  const response = await http.get(buildEmployeeLoansPath(employeeId))
  return response.data
}

export async function createEmployeeLoan(employeeId, loanPayload) {
  const response = await http.post(buildEmployeeLoansPath(employeeId), loanPayload)
  return response.data
}

export async function fetchEmployeeLoan(loanId) {
  const response = await http.get(buildLoanPath(loanId))
  return response.data
}

export async function updateEmployeeLoan(loanId, loanPayload) {
  const response = await http.put(buildLoanPath(loanId), loanPayload)
  return response.data
}

export async function cancelEmployeeLoan(loanId) {
  const response = await http.put(buildLoanPath(loanId) + CANCEL_SEGMENT)
  return response.data
}

export async function createLoanAdjustment(loanId, adjustmentPayload) {
  const response = await http.post(buildLoanPath(loanId) + ADJUSTMENTS_SEGMENT, adjustmentPayload)
  return response.data
}
