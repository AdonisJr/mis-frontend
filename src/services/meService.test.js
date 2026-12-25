import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import * as me from '@/services/meService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}))

const BLOB = { size: 3 }

beforeEach(() => {
  vi.clearAllMocks()
  http.get.mockResolvedValue({ data: { ok: true } })
  http.post.mockResolvedValue({ data: { ok: true } })
  http.put.mockResolvedValue({ data: { ok: true } })
})

describe('profile and change requests', () => {
  it('reads the profile and passes the request config through', async () => {
    await expect(me.fetchMyProfile({ skipAuthHandling: true })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/me/profile', { skipAuthHandling: true })
    await me.fetchMyProfile()
    expect(http.get).toHaveBeenLastCalledWith('/me/profile', {})
  })

  it('lists own change requests with the params', async () => {
    await me.fetchMyChangeRequests({ page: 2 })
    expect(http.get).toHaveBeenCalledWith('/me/change-requests', { params: { page: 2 } })
  })

  it('files a change request with the body', async () => {
    const changePayload = { requested_values: { contact: '0917' }, reason: null }
    await me.createMyChangeRequest(changePayload)
    expect(http.post).toHaveBeenCalledWith('/me/change-requests', changePayload)
  })

  it('cancels a change request and rejects a bad id', async () => {
    await me.cancelMyChangeRequest(4)
    expect(http.put).toHaveBeenCalledWith('/me/change-requests/4/cancel')
    await expect(me.cancelMyChangeRequest(0)).rejects.toThrow('A valid change request id is required.')
  })
})

describe('payslips and documents', () => {
  it('lists payslips', async () => {
    await me.fetchMyPayslips()
    expect(http.get).toHaveBeenCalledWith('/me/payslips', undefined)
  })

  it('downloads a payslip as a Blob and rejects a bad id', async () => {
    http.get.mockResolvedValue({ data: BLOB })
    await expect(me.downloadMyPayslipFile(6)).resolves.toBe(BLOB)
    expect(http.get).toHaveBeenCalledWith('/me/payslips/6/file', { responseType: 'blob' })
    await expect(me.downloadMyPayslipFile('6')).rejects.toThrow('A valid payslip id is required.')
  })

  it('lists documents and downloads one file', async () => {
    await me.fetchMyDocuments()
    expect(http.get).toHaveBeenCalledWith('/me/documents', undefined)
    http.get.mockResolvedValue({ data: BLOB })
    await expect(me.downloadMyDocumentFile(8)).resolves.toBe(BLOB)
    expect(http.get).toHaveBeenLastCalledWith('/me/documents/8/file', { responseType: 'blob' })
    await expect(me.downloadMyDocumentFile(null)).rejects.toThrow('A valid document id is required.')
  })
})

describe('leave', () => {
  it('reads leave types and balances for a year', async () => {
    await me.fetchMyLeaveTypes()
    expect(http.get).toHaveBeenCalledWith('/me/leave-types', undefined)
    await me.fetchMyLeaveBalances(2027)
    expect(http.get).toHaveBeenLastCalledWith('/me/leave-balances', { params: { year: 2027 } })
  })

  it('lists requests, counts days and files a request', async () => {
    await me.fetchMyLeaveRequests({ page: 1 })
    expect(http.get).toHaveBeenCalledWith('/me/leave-requests', { params: { page: 1 } })
    await me.fetchMyLeaveDayCount({ start_date: '2027-01-04', end_date: '2027-01-05' })
    expect(http.get).toHaveBeenLastCalledWith('/me/leave-requests/day-count', {
      params: { start_date: '2027-01-04', end_date: '2027-01-05' },
    })
    await me.createMyLeaveRequest({ leave_type_id: 1 })
    expect(http.post).toHaveBeenCalledWith('/me/leave-requests', { leave_type_id: 1 })
  })

  it('cancels a leave request and rejects a bad id', async () => {
    await me.cancelMyLeaveRequest(12)
    expect(http.put).toHaveBeenCalledWith('/me/leave-requests/12/cancel')
    await expect(me.cancelMyLeaveRequest(-1)).rejects.toThrow('A valid leave request id is required.')
  })
})

describe('time', () => {
  it('reads the DTR with the params', async () => {
    await me.fetchMyDailyRecords({ date_from: '2027-01-01', date_to: '2027-01-31' })
    expect(http.get).toHaveBeenCalledWith('/me/dtr', { params: { date_from: '2027-01-01', date_to: '2027-01-31' } })
  })

  it('lists and files time corrections', async () => {
    await me.fetchMyTimeCorrections({ page: 1 })
    expect(http.get).toHaveBeenCalledWith('/me/time-corrections', { params: { page: 1 } })
    await me.createMyTimeCorrection({ date: '2027-01-04' })
    expect(http.post).toHaveBeenCalledWith('/me/time-corrections', { date: '2027-01-04' })
  })

  it('lists and files overtime requests', async () => {
    await me.fetchMyOvertimeRequests({ page: 3 })
    expect(http.get).toHaveBeenCalledWith('/me/overtime-requests', { params: { page: 3 } })
    await me.createMyOvertimeRequest({ hours: '2.00' })
    expect(http.post).toHaveBeenCalledWith('/me/overtime-requests', { hours: '2.00' })
  })
})

describe('reviews', () => {
  it('lists own reviews', async () => {
    await me.fetchMyReviews()
    expect(http.get).toHaveBeenCalledWith('/me/reviews', undefined)
  })

  it('reads one own review and rejects a bad id', async () => {
    await me.fetchMyReview(8)
    expect(http.get).toHaveBeenCalledWith('/me/reviews/8', undefined)
    await expect(me.fetchMyReview(0)).rejects.toThrow('A valid review id is required.')
  })

  it('acknowledges an own review with the comment body', async () => {
    await me.acknowledgeMyReview(8, { comment: 'Thanks' })
    expect(http.put).toHaveBeenCalledWith('/me/reviews/8/acknowledge', { comment: 'Thanks' })
    await expect(me.acknowledgeMyReview(-1, { comment: null })).rejects.toThrow('A valid review id is required.')
  })
})
