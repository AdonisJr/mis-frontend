import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  approveTimeCorrection,
  createTimeCorrection,
  fetchTimeCorrection,
  fetchTimeCorrections,
  rejectTimeCorrection,
} from '@/services/timeCorrectionService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('timeCorrectionService', () => {
  it('lists with the params', async () => {
    http.get.mockResolvedValue({ data: { meta: {} } })
    await expect(fetchTimeCorrections({ status: 'pending', page: 2 })).resolves.toEqual({ meta: {} })
    expect(http.get).toHaveBeenCalledWith('/hr/time-corrections', { params: { status: 'pending', page: 2 } })
  })

  it('creates a request', async () => {
    http.post.mockResolvedValue({ data: { id: 1 } })
    await createTimeCorrection({ employee_id: 3 })
    expect(http.post).toHaveBeenCalledWith('/hr/time-corrections', { employee_id: 3 })
  })

  it('shows one request', async () => {
    http.get.mockResolvedValue({ data: { id: 4 } })
    await fetchTimeCorrection(4)
    expect(http.get).toHaveBeenCalledWith('/hr/time-corrections/4')
  })

  it('approves with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await approveTimeCorrection(4)
    expect(http.put).toHaveBeenCalledWith('/hr/time-corrections/4/approve')
  })

  it('rejects with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await rejectTimeCorrection(4)
    expect(http.put).toHaveBeenCalledWith('/hr/time-corrections/4/reject')
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchTimeCorrection(0)).rejects.toThrow('A valid time correction id is required.')
    await expect(approveTimeCorrection('4')).rejects.toThrow('A valid time correction id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
