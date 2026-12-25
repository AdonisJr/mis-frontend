import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createEmployeeDependent,
  deleteEmployeeDependent,
  fetchEmployeeDependents,
  updateEmployeeDependent,
} from '@/services/employeeDependentService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employeeDependentService', () => {
  it('lists the dependents of an employee', async () => {
    http.get.mockResolvedValue({ data: { dependents: [] } })
    await expect(fetchEmployeeDependents(3)).resolves.toEqual({ dependents: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/dependents')
  })

  it('creates a dependent', async () => {
    http.post.mockResolvedValue({ data: { ok: true } })
    await expect(createEmployeeDependent(3, { first_name: 'Ana' })).resolves.toEqual({ ok: true })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/3/dependents', { first_name: 'Ana' })
  })

  it('updates a dependent', async () => {
    http.put.mockResolvedValue({ data: { ok: true } })
    await expect(updateEmployeeDependent(7, { first_name: 'Ana' })).resolves.toEqual({ ok: true })
    expect(http.put).toHaveBeenCalledWith('/hr/employee-dependents/7', { first_name: 'Ana' })
  })

  it('deletes a dependent', async () => {
    http.delete.mockResolvedValue({ data: { ok: true } })
    await expect(deleteEmployeeDependent(7)).resolves.toEqual({ ok: true })
    expect(http.delete).toHaveBeenCalledWith('/hr/employee-dependents/7')
  })

  it('refuses an invalid id before any request', async () => {
    for (const badId of [0, -1, '5']) {
      await expect(fetchEmployeeDependents(badId)).rejects.toThrow()
      await expect(createEmployeeDependent(badId, {})).rejects.toThrow()
      await expect(updateEmployeeDependent(badId, {})).rejects.toThrow()
      await expect(deleteEmployeeDependent(badId)).rejects.toThrow()
    }
    for (const verb of [http.get, http.post, http.put, http.delete]) expect(verb).not.toHaveBeenCalled()
  })
})
