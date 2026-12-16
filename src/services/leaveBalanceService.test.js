import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createLeaveAdjustment,
  fetchEmployeeLeaveBalances,
  fetchLeaveBalance,
  fetchLeaveBalances,
  runLeaveCarryOver,
} from '@/services/leaveBalanceService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('leaveBalanceService', () => {
  it('lists with the params', async () => {
    http.get.mockResolvedValue({ data: { employees: [] } })
    await expect(fetchLeaveBalances({ year: 2031, page: 2 })).resolves.toEqual({ employees: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/leave-balances', { params: { year: 2031, page: 2 } })
  })

  it('shows one balance', async () => {
    http.get.mockResolvedValue({ data: {} })
    await fetchLeaveBalance(4)
    expect(http.get).toHaveBeenCalledWith('/hr/leave-balances/4')
  })

  it('lists one employee balances for a year', async () => {
    http.get.mockResolvedValue({ data: {} })
    await fetchEmployeeLeaveBalances(3, 2031)
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/leave-balances', { params: { year: 2031 } })
  })

  it('adjusts a balance', async () => {
    http.post.mockResolvedValue({ data: {} })
    const adjustmentPayload = { employee_id: 3, leave_type_id: 2, year: 2031, amount: '-1.50', reason: 'Fix' }
    await createLeaveAdjustment(adjustmentPayload)
    expect(http.post).toHaveBeenCalledWith('/hr/leave-balances/adjustments', adjustmentPayload)
  })

  it('runs the carry-over', async () => {
    http.post.mockResolvedValue({ data: { carried_count: 1 } })
    await expect(runLeaveCarryOver(2030)).resolves.toEqual({ carried_count: 1 })
    expect(http.post).toHaveBeenCalledWith('/hr/leave-balances/carry-over', { from_year: 2030 })
  })

  it('rejects bad ids before any request', async () => {
    await expect(fetchLeaveBalance(0)).rejects.toThrow('A valid leave balance id is required.')
    await expect(fetchEmployeeLeaveBalances('3', 2031)).rejects.toThrow('A valid employee id is required.')
    expect(http.get).not.toHaveBeenCalled()
  })
})
