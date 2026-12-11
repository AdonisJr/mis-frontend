import http from '@/services/http.js'

const TIME_CORRECTIONS_PATH = '/hr/time-corrections'
const APPROVE_SEGMENT = '/approve'
const REJECT_SEGMENT = '/reject'
const INVALID_ID_MESSAGE = 'A valid time correction id is required.'

function buildRequestPath(requestId) {
  if (!Number.isInteger(requestId) || requestId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${TIME_CORRECTIONS_PATH}/${requestId}`
}

export async function fetchTimeCorrections(listParams) {
  const response = await http.get(TIME_CORRECTIONS_PATH, { params: listParams })
  return response.data
}

export async function createTimeCorrection(requestPayload) {
  const response = await http.post(TIME_CORRECTIONS_PATH, requestPayload)
  return response.data
}

export async function fetchTimeCorrection(requestId) {
  const response = await http.get(buildRequestPath(requestId))
  return response.data
}

export async function approveTimeCorrection(requestId) {
  const response = await http.put(buildRequestPath(requestId) + APPROVE_SEGMENT)
  return response.data
}

export async function rejectTimeCorrection(requestId) {
  const response = await http.put(buildRequestPath(requestId) + REJECT_SEGMENT)
  return response.data
}
