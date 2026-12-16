import http from '@/services/http.js'

const LEAVE_TYPES_PATH = '/hr/leave-types'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_ID_MESSAGE = 'A valid leave type id is required.'

function buildTypePath(typeId) {
  if (!Number.isInteger(typeId) || typeId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${LEAVE_TYPES_PATH}/${typeId}`
}

export async function fetchLeaveTypes(typeListParams) {
  const response = await http.get(LEAVE_TYPES_PATH, { params: typeListParams })
  return response.data
}

export async function createLeaveType(typePayload) {
  const response = await http.post(LEAVE_TYPES_PATH, typePayload)
  return response.data
}

export async function updateLeaveType(typeId, typePayload) {
  const response = await http.put(buildTypePath(typeId), typePayload)
  return response.data
}

export async function deactivateLeaveType(typeId) {
  const response = await http.put(buildTypePath(typeId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivateLeaveType(typeId) {
  const response = await http.put(buildTypePath(typeId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deleteLeaveType(typeId) {
  const response = await http.delete(buildTypePath(typeId))
  return response.data
}
