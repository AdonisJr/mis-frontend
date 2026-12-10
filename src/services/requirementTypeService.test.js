import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createRequirementType,
  deactivateRequirementType,
  deleteRequirementType,
  fetchAllRequirementTypes,
  fetchRequirementTypes,
  reactivateRequirementType,
  updateRequirementType,
} from '@/services/requirementTypeService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid requirement type id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchRequirementTypes', () => {
  it('passes the params through unchanged', async () => {
    http.get.mockResolvedValue({ data: { requirement_types: [] } })
    await expect(fetchRequirementTypes({ page: 2, status: 'active' })).resolves.toEqual({ requirement_types: [] })
    expect(http.get).toHaveBeenCalledWith('/requirement-types', { params: { page: 2, status: 'active' } })
  })
})

describe('fetchAllRequirementTypes', () => {
  it('merges every page into one list', async () => {
    http.get.mockImplementation((_path, { params }) =>
      Promise.resolve({ data: { requirement_types: [{ id: params.page }], meta: { last_page: 3 } } }),
    )
    const result = await fetchAllRequirementTypes({ status: 'active' })
    expect(result).toEqual({ requirement_types: [{ id: 1 }, { id: 2 }, { id: 3 }] })
    expect(http.get).toHaveBeenCalledTimes(3)
    expect(http.get).toHaveBeenCalledWith('/requirement-types', { params: { status: 'active', page: 3 } })
  })
})

describe('write calls', () => {
  it('posts a new requirement type', async () => {
    http.post.mockResolvedValue({ data: { requirement_type: { id: 7 } } })
    await expect(createRequirementType({ name: 'PSA' })).resolves.toEqual({ requirement_type: { id: 7 } })
    expect(http.post).toHaveBeenCalledWith('/requirement-types', { name: 'PSA' })
  })

  it('puts an update to /requirement-types/{id}', async () => {
    http.put.mockResolvedValue({ data: { requirement_type: { id: 7 } } })
    await updateRequirementType(7, { name: 'PSA' })
    expect(http.put).toHaveBeenCalledWith('/requirement-types/7', { name: 'PSA' })
  })

  it('puts deactivate and reactivate to their paths', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivateRequirementType(7)
    await reactivateRequirementType(7)
    expect(http.put).toHaveBeenNthCalledWith(1, '/requirement-types/7/deactivate')
    expect(http.put).toHaveBeenNthCalledWith(2, '/requirement-types/7/reactivate')
  })

  it('deletes /requirement-types/{id}', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteRequirementType(7)
    expect(http.delete).toHaveBeenCalledWith('/requirement-types/7')
  })
})

describe('guards and errors', () => {
  it('refuses a bad id before any request', async () => {
    for (const badId of [0, '7', null, 1.5]) await expect(deleteRequirementType(badId)).rejects.toThrow(ID_MESSAGE)
    expect(http.delete).not.toHaveBeenCalled()
  })

  it('lets a 422 rejection pass through unchanged', async () => {
    const validationError = { response: { status: 422 } }
    http.post.mockRejectedValue(validationError)
    await expect(createRequirementType({})).rejects.toBe(validationError)
  })
})
