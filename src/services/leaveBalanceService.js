import http from '@/services/http.js'

const LEAVE_BALANCES_PATH = '/hr/leave-balances'
const ADJUSTMENTS_PATH = '/hr/leave-balances/adjustments'
const CARRY_OVER_PATH = '/hr/leave-balances/carry-over'
const HR_EMPLOYEES_PATH = '/hr/employees'
const BALANCES_SEGMENT = '/leave-balances'
const INVALID_BALANCE_ID_MESSAGE = 'A valid leave balance id is required.'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'

function buildBalancePath(balanceId) {
  if (!Number.isInteger(balanceId) || balanceId <= 0) throw new Error(INVALID_BALANCE_ID_MESSAGE)
  return `${LEAVE_BALANCES_PATH}/${balanceId}`
}

function buildEmployeeBalancesPath(employeeId) {
  if (!Number.isInteger(employeeId) || employeeId <= 0) throw new Error(INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${BALANCES_SEGMENT}`
}

export async function fetchLeaveBalances(balanceListParams) {
  const response = await http.get(LEAVE_BALANCES_PATH, { params: balanceListParams })
  return response.data
}

export async function fetchLeaveBalance(balanceId) {
  const response = await http.get(buildBalancePath(balanceId))
  return response.data
}

export async function fetchEmployeeLeaveBalances(employeeId, year) {
  const response = await http.get(buildEmployeeBalancesPath(employeeId), { params: { year } })
  return response.data
}

export async function createLeaveAdjustment(adjustmentPayload) {
  const response = await http.post(ADJUSTMENTS_PATH, adjustmentPayload)
  return response.data
}

export async function runLeaveCarryOver(fromYear) {
  const response = await http.post(CARRY_OVER_PATH, { from_year: fromYear })
  return response.data
}
