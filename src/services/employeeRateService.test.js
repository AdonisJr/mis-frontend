import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import { createRateChange, fetchRateChanges } from '@/services/employeeRateService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employeeRateService', () => {
  it('lists the rate changes of an employee', async () => {
    http.get.mockResolvedValue({ data: { rate_changes: [], current_rate: null } })
    await expect(fetchRateChanges(4)).resolves.toEqual({ rate_changes: [], current_rate: null })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/4/rate-changes')
  })

  it('posts a rate change', async () => {
    http.post.mockResolvedValue({ data: { rate_change: { id: 1 } } })
    const rateChangePayload = { rate: '1234.50', effective_date: '2026-12-01', reason: 'Raise', approved_by: null }
    await expect(createRateChange(4, rateChangePayload)).resolves.toEqual({ rate_change: { id: 1 } })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/4/rate-changes', rateChangePayload)
  })

  it('rejects a bad employee id before any request', async () => {
    await expect(fetchRateChanges(0)).rejects.toThrow('A valid employee id is required.')
    await expect(createRateChange('4', {})).rejects.toThrow('A valid employee id is required.')
    expect(http.get).not.toHaveBeenCalled()
  })
})
