import http from '@/services/http.js'

const PAYROLL_RUNS_PATH = '/hr/payroll-runs'
const PAYROLL_RUN_LINES_PATH = '/hr/payroll-run-lines'
const PAYROLL_ADJUSTMENTS_PATH = '/hr/payroll-run-adjustments'
const PAYROLL_EXCLUSIONS_PATH = '/hr/payroll-run-exclusions'
const COMPUTE_SEGMENT = '/compute'
const APPROVE_SEGMENT = '/approve'
const CANCEL_SEGMENT = '/cancel'
const REGISTER_SEGMENT = '/register'
const ADJUSTMENTS_SEGMENT = '/adjustments'
const EXCLUSIONS_SEGMENT = '/exclusions'
const PAYMENTS_SEGMENT = '/payments'
const LINE_PAYMENTS_SEGMENT = '/line-payments'
const BANK_FILE_SEGMENT = '/bank-file'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_RUN_ID_MESSAGE = 'A valid payroll run id is required.'
const INVALID_LINE_ID_MESSAGE = 'A valid payroll line id is required.'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_ADJUSTMENT_ID_MESSAGE = 'A valid adjustment id is required.'
const INVALID_EXCLUSION_ID_MESSAGE = 'A valid exclusion id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildRunPath(runId) {
  assertRecordId(runId, INVALID_RUN_ID_MESSAGE)
  return `${PAYROLL_RUNS_PATH}/${runId}`
}

export async function fetchPayrollRuns(runListParams) {
  const response = await http.get(PAYROLL_RUNS_PATH, { params: runListParams })
  return response.data
}

export async function fetchPayrollRun(runId) {
  const response = await http.get(buildRunPath(runId))
  return response.data
}

export async function createPayrollRun(runPayload) {
  const response = await http.post(PAYROLL_RUNS_PATH, runPayload)
  return response.data
}

export async function computePayrollRun(runId) {
  const response = await http.put(buildRunPath(runId) + COMPUTE_SEGMENT)
  return response.data
}

export async function computePayrollRunEmployee(runId, employeeId) {
  const computePath = buildRunPath(runId) + COMPUTE_SEGMENT
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  const response = await http.put(computePath, { employee_id: employeeId })
  return response.data
}

export async function approvePayrollRun(runId) {
  const response = await http.put(buildRunPath(runId) + APPROVE_SEGMENT)
  return response.data
}

export async function cancelPayrollRun(runId, cancelPayload) {
  const response = await http.put(buildRunPath(runId) + CANCEL_SEGMENT, cancelPayload)
  return response.data
}

export async function fetchPayrollRunLine(lineId) {
  assertRecordId(lineId, INVALID_LINE_ID_MESSAGE)
  const response = await http.get(`${PAYROLL_RUN_LINES_PATH}/${lineId}`)
  return response.data
}

export async function fetchPayrollRegister(runId) {
  const response = await http.get(buildRunPath(runId) + REGISTER_SEGMENT)
  return response.data
}

export async function createPayrollAdjustment(runId, adjustmentPayload) {
  const response = await http.post(buildRunPath(runId) + ADJUSTMENTS_SEGMENT, adjustmentPayload)
  return response.data
}

export async function updatePayrollAdjustment(adjustmentId, adjustmentPayload) {
  assertRecordId(adjustmentId, INVALID_ADJUSTMENT_ID_MESSAGE)
  const response = await http.put(`${PAYROLL_ADJUSTMENTS_PATH}/${adjustmentId}`, adjustmentPayload)
  return response.data
}

export async function deletePayrollAdjustment(adjustmentId) {
  assertRecordId(adjustmentId, INVALID_ADJUSTMENT_ID_MESSAGE)
  const response = await http.delete(`${PAYROLL_ADJUSTMENTS_PATH}/${adjustmentId}`)
  return response.data
}

export async function createPayrollExclusion(runId, exclusionPayload) {
  const response = await http.post(buildRunPath(runId) + EXCLUSIONS_SEGMENT, exclusionPayload)
  return response.data
}

export async function deletePayrollExclusion(exclusionId) {
  assertRecordId(exclusionId, INVALID_EXCLUSION_ID_MESSAGE)
  const response = await http.delete(`${PAYROLL_EXCLUSIONS_PATH}/${exclusionId}`)
  return response.data
}

export async function recordPayrollRunPayment(runId, paymentPayload) {
  const response = await http.post(buildRunPath(runId) + PAYMENTS_SEGMENT, paymentPayload)
  return response.data
}

export async function recordPayrollLinePayment(runId, linePaymentPayload) {
  const response = await http.post(buildRunPath(runId) + LINE_PAYMENTS_SEGMENT, linePaymentPayload)
  return response.data
}

export async function downloadPayrollBankFile(runId) {
  const response = await http.get(buildRunPath(runId) + BANK_FILE_SEGMENT, { responseType: BLOB_RESPONSE_TYPE })
  return response.data
}
