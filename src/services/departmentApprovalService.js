import http from '@/services/http.js'

const APPROVE_SEGMENT = '/approve'
const REJECT_SEGMENT = '/reject'
const UNKNOWN_KIND_MESSAGE = 'Unknown approval kind.'
const INVALID_ID_MESSAGE = 'A valid request id is required.'

export const APPROVAL_KIND_LEAVE = 'leave'
export const APPROVAL_KIND_CORRECTION = 'correction'
export const APPROVAL_KIND_OVERTIME = 'overtime'

const APPROVAL_PATHS = Object.freeze({
  [APPROVAL_KIND_LEAVE]: '/me/approvals/leave-requests',
  [APPROVAL_KIND_CORRECTION]: '/me/approvals/time-corrections',
  [APPROVAL_KIND_OVERTIME]: '/me/approvals/overtime-requests',
})

function buildKindPath(approvalKind) {
  const kindPath = APPROVAL_PATHS[approvalKind]
  if (!kindPath) throw new Error(UNKNOWN_KIND_MESSAGE)
  return kindPath
}

function buildDecisionPath(approvalKind, requestId) {
  const kindPath = buildKindPath(approvalKind)
  if (!Number.isInteger(requestId) || requestId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${kindPath}/${requestId}`
}

export async function fetchApprovalRequests(approvalKind, listParams) {
  const response = await http.get(buildKindPath(approvalKind), { params: listParams })
  return response.data
}

export async function approveApprovalRequest(approvalKind, requestId) {
  const response = await http.put(buildDecisionPath(approvalKind, requestId) + APPROVE_SEGMENT)
  return response.data
}

export async function rejectApprovalRequest(approvalKind, requestId) {
  const response = await http.put(buildDecisionPath(approvalKind, requestId) + REJECT_SEGMENT)
  return response.data
}
