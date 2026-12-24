import { buildLeaveDecisionMessage, buildLeaveRequestRows, LEAVE_REQUEST_COLUMNS } from '@/utils/leaveRequestDisplay.js'
import {
  CORRECTION_COLUMNS,
  OVERTIME_COLUMNS,
  buildCorrectionRows,
  buildDecisionMessage,
  buildOvertimeRows,
  canDecideRequest,
} from '@/utils/timekeepingRequestDisplay.js'

// redeclared because a util imports no service: mirrors departmentApprovalService kinds
const KIND_LEAVE = 'leave'
const KIND_CORRECTION = 'correction'
const KIND_OVERTIME = 'overtime'

export const APPROVAL_TABS = Object.freeze(
  [
    { value: KIND_LEAVE, label: 'Leave' },
    { value: KIND_CORRECTION, label: 'Corrections' },
    { value: KIND_OVERTIME, label: 'Overtime' },
  ].map((tab) => Object.freeze(tab)),
)

// mirrors the be response list keys of /me/approvals/*
export const APPROVAL_LIST_KEYS = Object.freeze({
  [KIND_LEAVE]: 'leave_requests',
  [KIND_CORRECTION]: 'time_corrections',
  [KIND_OVERTIME]: 'overtime_requests',
})

export const APPROVAL_COLUMNS = Object.freeze({
  [KIND_LEAVE]: LEAVE_REQUEST_COLUMNS,
  [KIND_CORRECTION]: CORRECTION_COLUMNS,
  [KIND_OVERTIME]: OVERTIME_COLUMNS,
})

const ROW_BUILDERS = Object.freeze({
  [KIND_LEAVE]: buildLeaveRequestRows,
  [KIND_CORRECTION]: buildCorrectionRows,
  [KIND_OVERTIME]: buildOvertimeRows,
})

export function buildApprovalRows(approvalKind, listResponse) {
  const requests = listResponse?.[APPROVAL_LIST_KEYS[approvalKind]]
  if (!Array.isArray(requests)) return []
  return ROW_BUILDERS[approvalKind](requests).map((row, rowIndex) => ({
    ...row,
    kind: approvalKind,
    canDecide: canDecideRequest(requests[rowIndex]),
    request: requests[rowIndex],
  }))
}

export function buildApprovalDecisionMessage(approvalRow, decision) {
  if (approvalRow?.kind === KIND_LEAVE) return buildLeaveDecisionMessage(approvalRow.request, decision)
  return buildDecisionMessage(approvalRow?.request, decision)
}
