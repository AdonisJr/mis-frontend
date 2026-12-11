import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  assignEmployeePaySchedule,
  createPaySchedule,
  deactivatePaySchedule,
  deletePayPeriod,
  deletePaySchedule,
  fetchEmployeePaySchedules,
  fetchPayPeriods,
  fetchPaySchedules,
  generatePayPeriods,
  reactivatePaySchedule,
  updatePaySchedule,
} from '@/services/payScheduleService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const SCHEDULE_ID_MESSAGE = 'A valid pay schedule id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('payScheduleService', () => {
  it('lists schedules with the params as is and no page', async () => {
    http.get.mockResolvedValue({ data: { pay_schedules: [] } })
    await expect(fetchPaySchedules({ search: 'semi', status: 'active' })).resolves.toEqual({ pay_schedules: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/pay-schedules', { params: { search: 'semi', status: 'active' } })
  })

  it('creates a schedule', async () => {
    http.post.mockResolvedValue({ data: { pay_schedule: { id: 1 } } })
    await expect(createPaySchedule({ name: 'Weekly' })).resolves.toEqual({ pay_schedule: { id: 1 } })
    expect(http.post).toHaveBeenCalledWith('/hr/pay-schedules', { name: 'Weekly' })
  })

  it('updates a schedule', async () => {
    http.put.mockResolvedValue({ data: { pay_schedule: { id: 5 } } })
    await updatePaySchedule(5, { name: 'Weekly' })
    expect(http.put).toHaveBeenCalledWith('/hr/pay-schedules/5', { name: 'Weekly' })
  })

  it('deactivates a schedule', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivatePaySchedule(5)
    expect(http.put).toHaveBeenCalledWith('/hr/pay-schedules/5/deactivate')
  })

  it('reactivates a schedule', async () => {
    http.put.mockResolvedValue({ data: {} })
    await reactivatePaySchedule(5)
    expect(http.put).toHaveBeenCalledWith('/hr/pay-schedules/5/reactivate')
  })

  it('deletes a schedule', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePaySchedule(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/pay-schedules/5')
  })

  it('lists the periods of a year', async () => {
    http.get.mockResolvedValue({ data: { pay_periods: [] } })
    await expect(fetchPayPeriods(5, { year: 2027 })).resolves.toEqual({ pay_periods: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/pay-schedules/5/periods', { params: { year: 2027 } })
  })

  it('generates the periods of a year', async () => {
    http.post.mockResolvedValue({ data: { created_count: 24 } })
    await expect(generatePayPeriods(5, { year: 2027 })).resolves.toEqual({ created_count: 24 })
    expect(http.post).toHaveBeenCalledWith('/hr/pay-schedules/5/periods', { year: 2027 })
  })

  it('deletes a period', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePayPeriod(9)
    expect(http.delete).toHaveBeenCalledWith('/hr/pay-periods/9')
  })

  it('lists the assignments of an employee', async () => {
    http.get.mockResolvedValue({ data: { pay_schedule_assignments: [], current_assignment: null } })
    await fetchEmployeePaySchedules(3)
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/pay-schedules')
  })

  it('assigns a schedule to an employee', async () => {
    http.post.mockResolvedValue({ data: {} })
    await assignEmployeePaySchedule(3, { pay_schedule_id: 2, effective_from: '2027-01-01' })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/3/pay-schedules', { pay_schedule_id: 2, effective_from: '2027-01-01' })
  })

  it('rejects a bad schedule id before any request', async () => {
    await expect(updatePaySchedule(0, {})).rejects.toThrow(SCHEDULE_ID_MESSAGE)
    await expect(deletePaySchedule('5')).rejects.toThrow(SCHEDULE_ID_MESSAGE)
    await expect(fetchPayPeriods(0, {})).rejects.toThrow(SCHEDULE_ID_MESSAGE)
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })

  it('rejects a bad period or employee id', async () => {
    await expect(deletePayPeriod(0)).rejects.toThrow('A valid pay period id is required.')
    await expect(fetchEmployeePaySchedules('3')).rejects.toThrow('A valid employee id is required.')
    expect(http.delete).not.toHaveBeenCalled()
  })
})
