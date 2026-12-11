import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  cancelEmployeeLoan,
  createEmployeeLoan,
  createLoanAdjustment,
  fetchEmployeeLoan,
  fetchEmployeeLoans,
  updateEmployeeLoan,
} from '@/services/employeeLoanService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employeeLoanService', () => {
  it('lists the loans of an employee', async () => {
    http.get.mockResolvedValue({ data: { loans: [] } })
    await expect(fetchEmployeeLoans(3)).resolves.toEqual({ loans: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/loans')
  })

  it('shows one loan', async () => {
    http.get.mockResolvedValue({ data: { loan: { id: 4 } } })
    await expect(fetchEmployeeLoan(4)).resolves.toEqual({ loan: { id: 4 } })
    expect(http.get).toHaveBeenCalledWith('/hr/loans/4')
  })

  it('creates a loan', async () => {
    http.post.mockResolvedValue({ data: { loan: { id: 4 } } })
    await createEmployeeLoan(3, { principal: '10000.00' })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/3/loans', { principal: '10000.00' })
  })

  it('updates a loan', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updateEmployeeLoan(4, { principal: '9000.00' })
    expect(http.put).toHaveBeenCalledWith('/hr/loans/4', { principal: '9000.00' })
  })

  it('cancels a loan with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await cancelEmployeeLoan(4)
    expect(http.put).toHaveBeenCalledWith('/hr/loans/4/cancel')
  })

  it('posts an adjustment', async () => {
    http.post.mockResolvedValue({ data: {} })
    await createLoanAdjustment(4, { amount: '2500.00', reason: 'Cash payment' })
    expect(http.post).toHaveBeenCalledWith('/hr/loans/4/adjustments', { amount: '2500.00', reason: 'Cash payment' })
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchEmployeeLoans(0)).rejects.toThrow('A valid employee id is required.')
    await expect(fetchEmployeeLoan('4')).rejects.toThrow('A valid loan id is required.')
    expect(http.get).not.toHaveBeenCalled()
  })
})
