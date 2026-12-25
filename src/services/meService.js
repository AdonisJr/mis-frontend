import http from '@/services/http.js'

const PROFILE_PATH = '/me/profile'
const CHANGE_REQUESTS_PATH = '/me/change-requests'
const PAYSLIPS_PATH = '/me/payslips'
const LEAVE_TYPES_PATH = '/me/leave-types'
const LEAVE_BALANCES_PATH = '/me/leave-balances'
const LEAVE_REQUESTS_PATH = '/me/leave-requests'
const DAY_COUNT_SEGMENT = '/day-count'
const DTR_PATH = '/me/dtr'
const TIME_CORRECTIONS_PATH = '/me/time-corrections'
const OVERTIME_REQUESTS_PATH = '/me/overtime-requests'
const DOCUMENTS_PATH = '/me/documents'
const REVIEWS_PATH = '/me/reviews'
const ACKNOWLEDGE_SEGMENT = '/acknowledge'
const CANCEL_SEGMENT = '/cancel'
const FILE_SEGMENT = '/file'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_CHANGE_REQUEST_ID_MESSAGE = 'A valid change request id is required.'
const INVALID_PAYSLIP_ID_MESSAGE = 'A valid payslip id is required.'
const INVALID_LEAVE_REQUEST_ID_MESSAGE = 'A valid leave request id is required.'
const INVALID_DOCUMENT_ID_MESSAGE = 'A valid document id is required.'
const INVALID_REVIEW_ID_MESSAGE = 'A valid review id is required.'

function buildRecordPath(basePath, recordId, message) {
  if (!Number.isInteger(recordId) || recordId <= 0) throw new Error(message)
  return `${basePath}/${recordId}`
}

async function getData(path, requestConfig) {
  const response = await http.get(path, requestConfig)
  return response.data
}

async function postData(path, payload) {
  const response = await http.post(path, payload)
  return response.data
}

async function putData(path) {
  const response = await http.put(path)
  return response.data
}

export async function fetchMyProfile(requestConfig = {}) {
  return getData(PROFILE_PATH, requestConfig)
}

export async function fetchMyChangeRequests(listParams) {
  return getData(CHANGE_REQUESTS_PATH, { params: listParams })
}

export async function createMyChangeRequest(changePayload) {
  return postData(CHANGE_REQUESTS_PATH, changePayload)
}

export async function cancelMyChangeRequest(changeRequestId) {
  const requestPath = buildRecordPath(CHANGE_REQUESTS_PATH, changeRequestId, INVALID_CHANGE_REQUEST_ID_MESSAGE)
  return putData(requestPath + CANCEL_SEGMENT)
}

export async function fetchMyPayslips() {
  return getData(PAYSLIPS_PATH)
}

export async function downloadMyPayslipFile(payslipId) {
  const filePath = buildRecordPath(PAYSLIPS_PATH, payslipId, INVALID_PAYSLIP_ID_MESSAGE) + FILE_SEGMENT
  return getData(filePath, { responseType: BLOB_RESPONSE_TYPE })
}

export async function fetchMyLeaveTypes() {
  return getData(LEAVE_TYPES_PATH)
}

export async function fetchMyLeaveBalances(year) {
  return getData(LEAVE_BALANCES_PATH, { params: { year } })
}

export async function fetchMyLeaveRequests(listParams) {
  return getData(LEAVE_REQUESTS_PATH, { params: listParams })
}

export async function fetchMyLeaveDayCount(dayCountParams) {
  return getData(LEAVE_REQUESTS_PATH + DAY_COUNT_SEGMENT, { params: dayCountParams })
}

export async function createMyLeaveRequest(requestPayload) {
  return postData(LEAVE_REQUESTS_PATH, requestPayload)
}

export async function cancelMyLeaveRequest(requestId) {
  const requestPath = buildRecordPath(LEAVE_REQUESTS_PATH, requestId, INVALID_LEAVE_REQUEST_ID_MESSAGE)
  return putData(requestPath + CANCEL_SEGMENT)
}

export async function fetchMyDailyRecords(dtrParams) {
  return getData(DTR_PATH, { params: dtrParams })
}

export async function fetchMyTimeCorrections(listParams) {
  return getData(TIME_CORRECTIONS_PATH, { params: listParams })
}

export async function createMyTimeCorrection(requestPayload) {
  return postData(TIME_CORRECTIONS_PATH, requestPayload)
}

export async function fetchMyOvertimeRequests(listParams) {
  return getData(OVERTIME_REQUESTS_PATH, { params: listParams })
}

export async function createMyOvertimeRequest(requestPayload) {
  return postData(OVERTIME_REQUESTS_PATH, requestPayload)
}

export async function fetchMyDocuments() {
  return getData(DOCUMENTS_PATH)
}

export async function downloadMyDocumentFile(documentId) {
  const filePath = buildRecordPath(DOCUMENTS_PATH, documentId, INVALID_DOCUMENT_ID_MESSAGE) + FILE_SEGMENT
  return getData(filePath, { responseType: BLOB_RESPONSE_TYPE })
}

export async function fetchMyReviews() {
  return getData(REVIEWS_PATH)
}

export async function fetchMyReview(reviewId) {
  return getData(buildRecordPath(REVIEWS_PATH, reviewId, INVALID_REVIEW_ID_MESSAGE))
}

export async function acknowledgeMyReview(reviewId, acknowledgePayload) {
  const acknowledgePath = buildRecordPath(REVIEWS_PATH, reviewId, INVALID_REVIEW_ID_MESSAGE) + ACKNOWLEDGE_SEGMENT
  const response = await http.put(acknowledgePath, acknowledgePayload)
  return response.data
}
