import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createLeaveType,
  deactivateLeaveType,
  deleteLeaveType,
  fetchLeaveTypes,
  reactivateLeaveType,
  updateLeaveType,
} from '@/services/leaveTypeService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('leaveTypeService', () => {
  it('lists with the params', async () => {
    http.get.mockResolvedValue({ data: { leave_types: [] } })
    await expect(fetchLeaveTypes({ status: 'active' })).resolves.toEqual({ leave_types: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/leave-types', { params: { status: 'active' } })
  })

  it('creates a type', async () => {
    http.post.mockResolvedValue({ data: { leave_type: { id: 1 } } })
    await createLeaveType({ code: 'SIL' })
    expect(http.post).toHaveBeenCalledWith('/hr/leave-types', { code: 'SIL' })
  })

  it('updates a type', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updateLeaveType(5, { name: 'Service' })
    expect(http.put).toHaveBeenCalledWith('/hr/leave-types/5', { name: 'Service' })
  })

  it('deactivates with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivateLeaveType(5)
    expect(http.put).toHaveBeenCalledWith('/hr/leave-types/5/deactivate')
  })

  it('reactivates with a body-less PUT', async () => {
    http.put.mockResolvedValue({ data: {} })
    await reactivateLeaveType(5)
    expect(http.put).toHaveBeenCalledWith('/hr/leave-types/5/reactivate')
  })

  it('deletes a type', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteLeaveType(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/leave-types/5')
  })

  it('rejects a bad id before any request', async () => {
    await expect(updateLeaveType(0, {})).rejects.toThrow('A valid leave type id is required.')
    await expect(deleteLeaveType('5')).rejects.toThrow('A valid leave type id is required.')
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
