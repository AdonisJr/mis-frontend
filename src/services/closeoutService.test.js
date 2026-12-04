import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  fetchCloseout,
  fetchCloseouts,
  fetchMyCloseouts,
  fetchMyDayCloseout,
  reopenCloseout,
  saveMyDayCloseoutCounts,
  submitMyDayCloseout,
  verifyCloseout,
} from '@/services/closeoutService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid closeout id is required.'
const CLOSEOUT_BODY = { cashier_closeout: { id: 7 } }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('closeoutService', () => {
  it('fetchMyDayCloseout sends the business date', async () => {
    http.get.mockResolvedValue({ data: CLOSEOUT_BODY })
    const result = await fetchMyDayCloseout('2026-12-04')
    expect(http.get).toHaveBeenCalledWith('/cashier-closeouts/my-day', { params: { business_date: '2026-12-04' } })
    expect(result).toEqual(CLOSEOUT_BODY)
  })

  it('saveMyDayCloseoutCounts puts the counts', async () => {
    const countsPayload = { business_date: '2026-12-04', denominations: { bill_1000: 3 }, counted_check_total: '0.00' }
    http.put.mockResolvedValue({ data: CLOSEOUT_BODY })
    const result = await saveMyDayCloseoutCounts(countsPayload)
    expect(http.put).toHaveBeenCalledWith('/cashier-closeouts/my-day/counts', countsPayload)
    expect(result).toEqual(CLOSEOUT_BODY)
  })

  it('submitMyDayCloseout puts the submit payload', async () => {
    const submitPayload = { business_date: '2026-12-04', remark: 'Short by one coin' }
    http.put.mockResolvedValue({ data: CLOSEOUT_BODY })
    const result = await submitMyDayCloseout(submitPayload)
    expect(http.put).toHaveBeenCalledWith('/cashier-closeouts/my-day/submit', submitPayload)
    expect(result).toEqual(CLOSEOUT_BODY)
  })

  it('fetchMyCloseouts sends the page params', async () => {
    const listBody = { cashier_closeouts: [], meta: { current_page: 2 } }
    http.get.mockResolvedValue({ data: listBody })
    const result = await fetchMyCloseouts({ page: 2 })
    expect(http.get).toHaveBeenCalledWith('/cashier-closeouts/mine', { params: { page: 2 } })
    expect(result).toEqual(listBody)
  })

  it('fetchCloseouts sends the filter params', async () => {
    const listBody = { cashier_closeouts: [], meta: {} }
    http.get.mockResolvedValue({ data: listBody })
    const result = await fetchCloseouts({ status: 'submitted', page: 1 })
    expect(http.get).toHaveBeenCalledWith('/cashier-closeouts', { params: { status: 'submitted', page: 1 } })
    expect(result).toEqual(listBody)
  })

  it('fetchCloseout gets one closeout', async () => {
    http.get.mockResolvedValue({ data: CLOSEOUT_BODY })
    const result = await fetchCloseout(5)
    expect(http.get).toHaveBeenCalledWith('/cashier-closeouts/5')
    expect(result).toEqual(CLOSEOUT_BODY)
  })

  it('verifyCloseout puts with no body', async () => {
    http.put.mockResolvedValue({ data: CLOSEOUT_BODY })
    const result = await verifyCloseout(7)
    expect(http.put).toHaveBeenCalledTimes(1)
    expect(http.put.mock.calls[0]).toEqual(['/cashier-closeouts/7/verify'])
    expect(result).toEqual(CLOSEOUT_BODY)
  })

  it('reopenCloseout puts the reason', async () => {
    http.put.mockResolvedValue({ data: CLOSEOUT_BODY })
    const result = await reopenCloseout(7, { reason: 'Recount' })
    expect(http.put).toHaveBeenCalledWith('/cashier-closeouts/7/reopen', { reason: 'Recount' })
    expect(result).toEqual(CLOSEOUT_BODY)
  })

  it('rejects an invalid id before any request', async () => {
    await expect(fetchCloseout('5')).rejects.toThrow(ID_MESSAGE)
    await expect(verifyCloseout(0)).rejects.toThrow(ID_MESSAGE)
    await expect(reopenCloseout(-1, {})).rejects.toThrow(ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
