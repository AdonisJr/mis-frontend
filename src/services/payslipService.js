import http from '@/services/http.js'

const PAYROLL_RUNS_PATH = '/hr/payroll-runs'
const EMPLOYEES_PATH = '/hr/employees'
const PAYSLIPS_PATH = '/hr/payslips'
const PAYSLIPS_SEGMENT = '/payslips'
const FILE_SEGMENT = '/file'
const GENERATE_SEGMENT = '/generate'
const PAYSLIP_EMAILS_SEGMENT = '/payslip-emails'
const RESEND_SEGMENT = '/resend'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_RUN_ID_MESSAGE = 'A valid payroll run id is required.'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_PAYSLIP_ID_MESSAGE = 'A valid payslip id is required.'

export const PAYSLIP_EMAIL_SCOPE_ALL = 'all'
export const PAYSLIP_EMAIL_SCOPE_FAILED = 'failed'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildRunPath(runId) {
  assertRecordId(runId, INVALID_RUN_ID_MESSAGE)
  return `${PAYROLL_RUNS_PATH}/${runId}`
}

function buildPayslipPath(payslipId) {
  assertRecordId(payslipId, INVALID_PAYSLIP_ID_MESSAGE)
  return `${PAYSLIPS_PATH}/${payslipId}`
}

export async function fetchRunPayslips(runId) {
  const response = await http.get(buildRunPath(runId) + PAYSLIPS_SEGMENT)
  return response.data
}

export async function fetchEmployeePayslips(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  const response = await http.get(`${EMPLOYEES_PATH}/${employeeId}${PAYSLIPS_SEGMENT}`)
  return response.data
}

export async function downloadPayslipFile(payslipId) {
  const response = await http.get(buildPayslipPath(payslipId) + FILE_SEGMENT, { responseType: BLOB_RESPONSE_TYPE })
  return response.data
}

export async function downloadRunPayslipsFile(runId) {
  const response = await http.get(buildRunPath(runId) + PAYSLIPS_SEGMENT + FILE_SEGMENT, {
    responseType: BLOB_RESPONSE_TYPE,
  })
  return response.data
}

export async function sendRunPayslipEmails(runId, emailScope) {
  const response = await http.post(buildRunPath(runId) + PAYSLIP_EMAILS_SEGMENT, { scope: emailScope })
  return response.data
}

export async function resendPayslipEmail(payslipId) {
  const response = await http.post(buildPayslipPath(payslipId) + RESEND_SEGMENT)
  return response.data
}

export async function generateRunPayslips(runId) {
  const response = await http.post(buildRunPath(runId) + PAYSLIPS_SEGMENT + GENERATE_SEGMENT)
  return response.data
}
