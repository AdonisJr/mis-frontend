import http from '@/services/http.js'

const OVERTIME_REQUESTS_PATH = '/hr/overtime-requests'
const APPROVE_SEGMENT = '/approve'
const REJECT_SEGMENT = '/reject'
const INVALID_ID_MESSAGE = 'A valid overtime request id is required.'

function buildRequestPath(requestId) {
  if (!Number.isInteger(requestId) || requestId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${OVERTIME_REQUESTS_PATH}/${requestId}`
}

export async function fetchOvertimeRequests(listParams) {
  const response = await http.get(OVERTIME_REQUESTS_PATH, { params: listParams })
  return response.data
}

export async function createOvertimeRequest(requestPayload) {
  const response = await http.post(OVERTIME_REQUESTS_PATH, requestPayload)
  return response.data
}

export async function fetchOvertimeRequest(requestId) {
  const response = await http.get(buildRequestPath(requestId))
  return response.data
}

export async function approveOvertimeRequest(requestId) {
  const response = await http.put(buildRequestPath(requestId) + APPROVE_SEGMENT)
  return response.data
}

export async function rejectOvertimeRequest(requestId) {
  const response = await http.put(buildRequestPath(requestId) + REJECT_SEGMENT)
  return response.data
}
