import http from '@/services/http.js'

const CHANGE_REQUESTS_PATH = '/hr/change-requests'
const APPROVE_SEGMENT = '/approve'
const REJECT_SEGMENT = '/reject'
const INVALID_ID_MESSAGE = 'A valid change request id is required.'

function buildChangeRequestPath(changeRequestId) {
  if (!Number.isInteger(changeRequestId) || changeRequestId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${CHANGE_REQUESTS_PATH}/${changeRequestId}`
}

export async function fetchChangeRequests(listParams) {
  const response = await http.get(CHANGE_REQUESTS_PATH, { params: listParams })
  return response.data
}

export async function fetchChangeRequest(changeRequestId) {
  const response = await http.get(buildChangeRequestPath(changeRequestId))
  return response.data
}

export async function approveChangeRequest(changeRequestId) {
  const response = await http.put(buildChangeRequestPath(changeRequestId) + APPROVE_SEGMENT)
  return response.data
}

export async function rejectChangeRequest(changeRequestId) {
  const response = await http.put(buildChangeRequestPath(changeRequestId) + REJECT_SEGMENT)
  return response.data
}
