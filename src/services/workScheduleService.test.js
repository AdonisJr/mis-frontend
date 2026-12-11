import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  assignEmployeeWorkSchedule,
  createWorkSchedule,
  deactivateWorkSchedule,
  deleteWorkSchedule,
  fetchEmployeeWorkSchedules,
  fetchWorkSchedules,
  reactivateWorkSchedule,
  updateWorkSchedule,
} from '@/services/workScheduleService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const SCHEDULE_ID_MESSAGE = 'A valid work schedule id is required.'
const EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('workScheduleService', () => {
  it('lists schedules with the params as is', async () => {
    http.get.mockResolvedValue({ data: { work_schedules: [] } })
    await expect(fetchWorkSchedules({ search: 'reg', status: 'active' })).resolves.toEqual({ work_schedules: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/work-schedules', { params: { search: 'reg', status: 'active' } })
  })

  it('creates a schedule', async () => {
    http.post.mockResolvedValue({ data: { work_schedule: { id: 1 } } })
    await expect(createWorkSchedule({ name: 'Half day' })).resolves.toEqual({ work_schedule: { id: 1 } })
    expect(http.post).toHaveBeenCalledWith('/hr/work-schedules', { name: 'Half day' })
  })

  it('updates a schedule', async () => {
    http.put.mockResolvedValue({ data: { work_schedule: { id: 5 } } })
    await updateWorkSchedule(5, { name: 'Half day' })
    expect(http.put).toHaveBeenCalledWith('/hr/work-schedules/5', { name: 'Half day' })
  })

  it('deactivates and reactivates a schedule', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivateWorkSchedule(5)
    await reactivateWorkSchedule(5)
    expect(http.put).toHaveBeenNthCalledWith(1, '/hr/work-schedules/5/deactivate')
    expect(http.put).toHaveBeenNthCalledWith(2, '/hr/work-schedules/5/reactivate')
  })

  it('deletes a schedule', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteWorkSchedule(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/work-schedules/5')
  })

  it('lists the assignments of an employee', async () => {
    http.get.mockResolvedValue({ data: { work_schedule_assignments: [], current_assignment: null } })
    await fetchEmployeeWorkSchedules(3)
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/work-schedules')
  })

  it('assigns a schedule to an employee', async () => {
    http.post.mockResolvedValue({ data: {} })
    await assignEmployeeWorkSchedule(3, { work_schedule_id: 2, effective_from: '2030-09-01' })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/3/work-schedules', {
      work_schedule_id: 2,
      effective_from: '2030-09-01',
    })
  })

  it('rejects a bad schedule id before any request', async () => {
    await expect(updateWorkSchedule(0, {})).rejects.toThrow(SCHEDULE_ID_MESSAGE)
    await expect(deleteWorkSchedule('5')).rejects.toThrow(SCHEDULE_ID_MESSAGE)
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })

  it('rejects a bad employee id before any request', async () => {
    await expect(fetchEmployeeWorkSchedules(0)).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
    await expect(assignEmployeeWorkSchedule('3', {})).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
  })
})
