import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  approveOvertimeRequest,
  createOvertimeRequest,
  fetchOvertimeRequest,
  fetchOvertimeRequests,
  rejectOvertimeRequest,
} from '@/services/overtimeRequestService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('overtimeRequestService', () => {
  it('lists with the params', async () => {
    http.get.mockResolvedValue({ data: { meta: {} } })
    await expect(fetchOvertimeRequests({ status: 'pending', page: 2 })).resolves.toEqual({ meta: {} })
    expect(http.get).toHaveBeenCalledWith('/hr/overtime-requests', { params: { status: 'pending', page: 2 } })
  })

  it('creates a request', async () => {
    http.post.mockResolvedValue({ data: { id: 1 } })
    await createOvertimeRequest({ employee_id: 3 })
    expect(http.post).toHaveBeenCalledWith('/hr/overtime-requests', { employee_id: 3 })
  })

  it('shows one request', async () => {
    http.get.mockResolvedValue({ data: { id: 4 } })
    await fetchOvertimeRequest(4)
    expect(http.get).toHaveBeenCalledWith('/hr/overtime-requests/4')
  })

  it('approves with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await approveOvertimeRequest(4)
    expect(http.put).toHaveBeenCalledWith('/hr/overtime-requests/4/approve')
  })

  it('rejects with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await rejectOvertimeRequest(4)
    expect(http.put).toHaveBeenCalledWith('/hr/overtime-requests/4/reject')
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchOvertimeRequest(0)).rejects.toThrow('A valid overtime request id is required.')
    await expect(approveOvertimeRequest('4')).rejects.toThrow('A valid overtime request id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
