import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  approveChangeRequest,
  fetchChangeRequest,
  fetchChangeRequests,
  rejectChangeRequest,
} from '@/services/employeeChangeRequestService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}))

const ID_MESSAGE = 'A valid change request id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employeeChangeRequestService', () => {
  it('lists change requests with the params unchanged', async () => {
    http.get.mockResolvedValue({ data: { change_requests: [] } })
    await expect(fetchChangeRequests({ status: 'pending', page: 1 })).resolves.toEqual({ change_requests: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/change-requests', { params: { status: 'pending', page: 1 } })
  })

  it('shows one change request', async () => {
    http.get.mockResolvedValue({ data: { change_request: { id: 3 } } })
    await expect(fetchChangeRequest(3)).resolves.toEqual({ change_request: { id: 3 } })
    expect(http.get).toHaveBeenCalledWith('/hr/change-requests/3')
  })

  it('approves a change request', async () => {
    http.put.mockResolvedValue({ data: { change_request: { id: 3 } } })
    await approveChangeRequest(3)
    expect(http.put).toHaveBeenCalledWith('/hr/change-requests/3/approve')
  })

  it('rejects a change request', async () => {
    http.put.mockResolvedValue({ data: { change_request: { id: 3 } } })
    await rejectChangeRequest(3)
    expect(http.put).toHaveBeenCalledWith('/hr/change-requests/3/reject')
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchChangeRequest('3')).rejects.toThrow(ID_MESSAGE)
    await expect(approveChangeRequest(0)).rejects.toThrow(ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
