import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createDepartment,
  deactivateDepartment,
  deleteDepartment,
  fetchAllDepartments,
  fetchDepartments,
  reactivateDepartment,
  updateDepartment,
} from '@/services/departmentService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid department id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchDepartments', () => {
  it('passes the params through unchanged', async () => {
    http.get.mockResolvedValue({ data: { departments: [] } })
    await expect(fetchDepartments({ page: 2, status: 'active' })).resolves.toEqual({ departments: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/departments', { params: { page: 2, status: 'active' } })
  })
})

describe('fetchAllDepartments', () => {
  it('merges every page into one list', async () => {
    http.get.mockImplementation((_path, { params }) =>
      Promise.resolve({ data: { departments: [{ id: params.page }], meta: { last_page: 3 } } }),
    )
    const mergedList = await fetchAllDepartments({ status: 'active' })
    expect(mergedList).toEqual({ departments: [{ id: 1 }, { id: 2 }, { id: 3 }] })
    expect(http.get).toHaveBeenCalledTimes(3)
    expect(http.get).toHaveBeenCalledWith('/hr/departments', { params: { status: 'active', page: 3 } })
  })
})

describe('write calls', () => {
  it('posts a new record', async () => {
    http.post.mockResolvedValue({ data: { id: 7 } })
    await expect(createDepartment({ name: 'A' })).resolves.toEqual({ id: 7 })
    expect(http.post).toHaveBeenCalledWith('/hr/departments', { name: 'A' })
  })

  it('puts an update to the item path', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updateDepartment(7, { name: 'A' })
    expect(http.put).toHaveBeenCalledWith('/hr/departments/7', { name: 'A' })
  })

  it('puts deactivate and reactivate to their paths', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivateDepartment(7)
    await reactivateDepartment(7)
    expect(http.put).toHaveBeenNthCalledWith(1, '/hr/departments/7/deactivate')
    expect(http.put).toHaveBeenNthCalledWith(2, '/hr/departments/7/reactivate')
  })

  it('deletes the record', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteDepartment(7)
    expect(http.delete).toHaveBeenCalledWith('/hr/departments/7')
  })

  it('rejects a bad id before any request', async () => {
    await expect(updateDepartment(0, {})).rejects.toThrow(ID_MESSAGE)
    await expect(deleteDepartment('7')).rejects.toThrow(ID_MESSAGE)
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
