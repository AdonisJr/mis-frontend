import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import { fetchDailyRecords, fetchTimekeepingSummary } from '@/services/timekeepingService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('timekeepingService', () => {
  it('reads daily records with the params', async () => {
    http.get.mockResolvedValue({ data: { employees: [] } })
    await expect(fetchDailyRecords({ pay_period_id: 9, page: 2 })).resolves.toEqual({ employees: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/daily-records', { params: { pay_period_id: 9, page: 2 } })
  })

  it('reads the period summary', async () => {
    http.get.mockResolvedValue({ data: { rows: [] } })
    await expect(fetchTimekeepingSummary(9)).resolves.toEqual({ rows: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/pay-periods/9/timekeeping-summary')
  })

  it('rejects a bad period id before any request', async () => {
    await expect(fetchTimekeepingSummary('9')).rejects.toThrow('A valid pay period id is required.')
    expect(http.get).not.toHaveBeenCalled()
  })
})
