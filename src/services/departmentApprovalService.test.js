import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  APPROVAL_KIND_CORRECTION,
  APPROVAL_KIND_LEAVE,
  APPROVAL_KIND_OVERTIME,
  approveApprovalRequest,
  fetchApprovalRequests,
  rejectApprovalRequest,
} from '@/services/departmentApprovalService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('departmentApprovalService', () => {
  it('lists each queue on its own path', async () => {
    http.get.mockResolvedValue({ data: { leave_requests: [] } })
    await fetchApprovalRequests(APPROVAL_KIND_LEAVE, { page: 1 })
    await fetchApprovalRequests(APPROVAL_KIND_CORRECTION, { page: 2 })
    await fetchApprovalRequests(APPROVAL_KIND_OVERTIME, { page: 3 })
    expect(http.get).toHaveBeenNthCalledWith(1, '/me/approvals/leave-requests', { params: { page: 1 } })
    expect(http.get).toHaveBeenNthCalledWith(2, '/me/approvals/time-corrections', { params: { page: 2 } })
    expect(http.get).toHaveBeenNthCalledWith(3, '/me/approvals/overtime-requests', { params: { page: 3 } })
  })

  it('approves a request', async () => {
    http.put.mockResolvedValue({ data: { leave_request: { id: 4 } } })
    await expect(approveApprovalRequest(APPROVAL_KIND_LEAVE, 4)).resolves.toEqual({ leave_request: { id: 4 } })
    expect(http.put).toHaveBeenCalledWith('/me/approvals/leave-requests/4/approve')
  })

  it('rejects a request', async () => {
    http.put.mockResolvedValue({ data: { time_correction: { id: 9 } } })
    await rejectApprovalRequest(APPROVAL_KIND_CORRECTION, 9)
    expect(http.put).toHaveBeenCalledWith('/me/approvals/time-corrections/9/reject')
  })

  it('rejects an unknown kind or a bad id before any request', async () => {
    await expect(fetchApprovalRequests('bogus', {})).rejects.toThrow('Unknown approval kind.')
    await expect(approveApprovalRequest(APPROVAL_KIND_OVERTIME, 0)).rejects.toThrow('A valid request id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
