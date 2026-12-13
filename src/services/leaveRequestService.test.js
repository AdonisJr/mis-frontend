import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  approveLeaveRequest,
  cancelLeaveRequest,
  createLeaveRequest,
  fetchLeaveCalendar,
  fetchLeaveDayCount,
  fetchLeaveRequest,
  fetchLeaveRequests,
  rejectLeaveRequest,
} from '@/services/leaveRequestService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('leaveRequestService', () => {
  it('lists with the params', async () => {
    http.get.mockResolvedValue({ data: { meta: {} } })
    await expect(fetchLeaveRequests({ status: 'pending', page: 2 })).resolves.toEqual({ meta: {} })
    expect(http.get).toHaveBeenCalledWith('/hr/leave-requests', { params: { status: 'pending', page: 2 } })
  })

  it('creates a request', async () => {
    http.post.mockResolvedValue({ data: {} })
    await createLeaveRequest({ employee_id: 3 })
    expect(http.post).toHaveBeenCalledWith('/hr/leave-requests', { employee_id: 3 })
  })

  it('shows one request', async () => {
    http.get.mockResolvedValue({ data: {} })
    await fetchLeaveRequest(4)
    expect(http.get).toHaveBeenCalledWith('/hr/leave-requests/4')
  })

  it('asks for the day count', async () => {
    http.get.mockResolvedValue({ data: { days: '1.00' } })
    const dayCountParams = { employee_id: 3, start_date: '2031-03-03', end_date: '2031-03-03' }
    await expect(fetchLeaveDayCount(dayCountParams)).resolves.toEqual({ days: '1.00' })
    expect(http.get).toHaveBeenCalledWith('/hr/leave-requests/day-count', { params: dayCountParams })
  })

  it('approves with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await approveLeaveRequest(4)
    expect(http.put).toHaveBeenCalledWith('/hr/leave-requests/4/approve')
  })

  it('rejects with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await rejectLeaveRequest(4)
    expect(http.put).toHaveBeenCalledWith('/hr/leave-requests/4/reject')
  })

  it('cancels with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await cancelLeaveRequest(4)
    expect(http.put).toHaveBeenCalledWith('/hr/leave-requests/4/cancel')
  })

  it('reads the calendar', async () => {
    http.get.mockResolvedValue({ data: { days: [] } })
    await fetchLeaveCalendar({ date_from: '2031-02-24', date_to: '2031-04-06' })
    expect(http.get).toHaveBeenCalledWith('/hr/leave-calendar', {
      params: { date_from: '2031-02-24', date_to: '2031-04-06' },
    })
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchLeaveRequest(0)).rejects.toThrow('A valid leave request id is required.')
    await expect(cancelLeaveRequest('4')).rejects.toThrow('A valid leave request id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
