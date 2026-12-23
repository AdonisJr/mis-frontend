import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  approvePayrollRun,
  cancelPayrollRun,
  computePayrollRun,
  computePayrollRunEmployee,
  createPayrollAdjustment,
  createPayrollExclusion,
  createPayrollRun,
  deletePayrollAdjustment,
  deletePayrollExclusion,
  downloadPayrollBankFile,
  fetchPayrollRegister,
  fetchPayrollRun,
  fetchPayrollRunLine,
  fetchPayrollRuns,
  recordPayrollLinePayment,
  recordPayrollRunPayment,
  updatePayrollAdjustment,
} from '@/services/payrollRunService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const RUN_ID_MESSAGE = 'A valid payroll run id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('payrollRunService', () => {
  it('lists runs with the params as is', async () => {
    http.get.mockResolvedValue({ data: { payroll_runs: [] } })
    await expect(fetchPayrollRuns({ status: 'draft', page: 2 })).resolves.toEqual({ payroll_runs: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs', { params: { status: 'draft', page: 2 } })
  })

  it('reads one run', async () => {
    http.get.mockResolvedValue({ data: { payroll_run: { id: 5 } } })
    await expect(fetchPayrollRun(5)).resolves.toEqual({ payroll_run: { id: 5 } })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs/5')
  })

  it('creates a run', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 1 } } })
    await createPayrollRun({ type: 'regular', pay_period_id: 12 })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs', { type: 'regular', pay_period_id: 12 })
  })

  it('computes a whole run with no body', async () => {
    http.put.mockResolvedValue({ data: { payroll_run: { id: 5 } } })
    await computePayrollRun(5)
    expect(http.put).toHaveBeenCalledWith('/hr/payroll-runs/5/compute')
  })

  it('computes one employee of a run', async () => {
    http.put.mockResolvedValue({ data: {} })
    await computePayrollRunEmployee(5, 3)
    expect(http.put).toHaveBeenCalledWith('/hr/payroll-runs/5/compute', { employee_id: 3 })
  })

  it('approves a run with no body', async () => {
    http.put.mockResolvedValue({ data: {} })
    await approvePayrollRun(5)
    expect(http.put).toHaveBeenCalledWith('/hr/payroll-runs/5/approve')
  })

  it('cancels a run with a reason', async () => {
    http.put.mockResolvedValue({ data: {} })
    await cancelPayrollRun(5, { reason: 'Wrong period' })
    expect(http.put).toHaveBeenCalledWith('/hr/payroll-runs/5/cancel', { reason: 'Wrong period' })
  })

  it('reads one line', async () => {
    http.get.mockResolvedValue({ data: { payroll_run_line: { id: 8 } } })
    await expect(fetchPayrollRunLine(8)).resolves.toEqual({ payroll_run_line: { id: 8 } })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-run-lines/8')
  })

  it('reads the register', async () => {
    http.get.mockResolvedValue({ data: { payroll_register: {} } })
    await fetchPayrollRegister(5)
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs/5/register')
  })

  it('creates an adjustment', async () => {
    http.post.mockResolvedValue({ data: { adjustment: { id: 1 } } })
    await createPayrollAdjustment(5, { employee_id: 3, pay_item_type_id: 9, amount: '500.00', reason: 'Bonus' })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/5/adjustments', {
      employee_id: 3,
      pay_item_type_id: 9,
      amount: '500.00',
      reason: 'Bonus',
    })
  })

  it('updates an adjustment', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updatePayrollAdjustment(7, { amount: '10.00' })
    expect(http.put).toHaveBeenCalledWith('/hr/payroll-run-adjustments/7', { amount: '10.00' })
  })

  it('deletes an adjustment', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePayrollAdjustment(7)
    expect(http.delete).toHaveBeenCalledWith('/hr/payroll-run-adjustments/7')
  })

  it('creates an exclusion', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 5 } } })
    await createPayrollExclusion(5, { employee_id: 3, reason: 'On leave' })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/5/exclusions', { employee_id: 3, reason: 'On leave' })
  })

  it('deletes an exclusion', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePayrollExclusion(4)
    expect(http.delete).toHaveBeenCalledWith('/hr/payroll-run-exclusions/4')
  })

  it('records a whole-run payment', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 5 } } })
    await expect(recordPayrollRunPayment(5, { payment_date: '2030-09-20' })).resolves.toEqual({ payroll_run: { id: 5 } })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/5/payments', { payment_date: '2030-09-20' })
  })

  it('records a line payment', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 5 } } })
    await recordPayrollLinePayment(5, { payment_date: '2030-09-20', line_ids: [7] })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/5/line-payments', { payment_date: '2030-09-20', line_ids: [7] })
  })

  it('downloads the bank file as a blob', async () => {
    const fileBlob = { size: 3 }
    http.get.mockResolvedValue({ data: fileBlob })
    await expect(downloadPayrollBankFile(5)).resolves.toBe(fileBlob)
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs/5/bank-file', { responseType: 'blob' })
  })

  it('rejects bad ids before any request', async () => {
    await expect(downloadPayrollBankFile(0)).rejects.toThrow(RUN_ID_MESSAGE)
    await expect(fetchPayrollRun(0)).rejects.toThrow(RUN_ID_MESSAGE)
    await expect(computePayrollRun('5')).rejects.toThrow(RUN_ID_MESSAGE)
    await expect(computePayrollRunEmployee(5, '3')).rejects.toThrow('A valid employee id is required.')
    await expect(fetchPayrollRunLine(0)).rejects.toThrow('A valid payroll line id is required.')
    await expect(updatePayrollAdjustment('7', {})).rejects.toThrow('A valid adjustment id is required.')
    await expect(deletePayrollExclusion(0)).rejects.toThrow('A valid exclusion id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
