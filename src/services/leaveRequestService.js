import http from '@/services/http.js'

const LEAVE_REQUESTS_PATH = '/hr/leave-requests'
const DAY_COUNT_PATH = '/hr/leave-requests/day-count'
const LEAVE_CALENDAR_PATH = '/hr/leave-calendar'
const APPROVE_SEGMENT = '/approve'
const REJECT_SEGMENT = '/reject'
const CANCEL_SEGMENT = '/cancel'
const INVALID_ID_MESSAGE = 'A valid leave request id is required.'

function buildRequestPath(requestId) {
  if (!Number.isInteger(requestId) || requestId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${LEAVE_REQUESTS_PATH}/${requestId}`
}

export async function fetchLeaveRequests(requestListParams) {
  const response = await http.get(LEAVE_REQUESTS_PATH, { params: requestListParams })
  return response.data
}

export async function createLeaveRequest(requestPayload) {
  const response = await http.post(LEAVE_REQUESTS_PATH, requestPayload)
  return response.data
}

export async function fetchLeaveRequest(requestId) {
  const response = await http.get(buildRequestPath(requestId))
  return response.data
}

export async function fetchLeaveDayCount(dayCountParams) {
  const response = await http.get(DAY_COUNT_PATH, { params: dayCountParams })
  return response.data
}

export async function approveLeaveRequest(requestId) {
  const response = await http.put(buildRequestPath(requestId) + APPROVE_SEGMENT)
  return response.data
}

export async function rejectLeaveRequest(requestId) {
  const response = await http.put(buildRequestPath(requestId) + REJECT_SEGMENT)
  return response.data
}

export async function cancelLeaveRequest(requestId) {
  const response = await http.put(buildRequestPath(requestId) + CANCEL_SEGMENT)
  return response.data
}

export async function fetchLeaveCalendar(calendarParams) {
  const response = await http.get(LEAVE_CALENDAR_PATH, { params: calendarParams })
  return response.data
}
