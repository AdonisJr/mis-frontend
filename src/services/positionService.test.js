import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createPosition,
  deactivatePosition,
  deletePosition,
  fetchAllPositions,
  fetchPositions,
  reactivatePosition,
  updatePosition,
} from '@/services/positionService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid position id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchPositions', () => {
  it('passes the params through unchanged', async () => {
    http.get.mockResolvedValue({ data: { positions: [] } })
    await expect(fetchPositions({ page: 2, status: 'active' })).resolves.toEqual({ positions: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/positions', { params: { page: 2, status: 'active' } })
  })
})

describe('fetchAllPositions', () => {
  it('merges every page into one list', async () => {
    http.get.mockImplementation((_path, { params }) =>
      Promise.resolve({ data: { positions: [{ id: params.page }], meta: { last_page: 3 } } }),
    )
    const mergedList = await fetchAllPositions({ status: 'active' })
    expect(mergedList).toEqual({ positions: [{ id: 1 }, { id: 2 }, { id: 3 }] })
    expect(http.get).toHaveBeenCalledTimes(3)
    expect(http.get).toHaveBeenCalledWith('/hr/positions', { params: { status: 'active', page: 3 } })
  })
})

describe('write calls', () => {
  it('posts a new record', async () => {
    http.post.mockResolvedValue({ data: { id: 7 } })
    await expect(createPosition({ name: 'A' })).resolves.toEqual({ id: 7 })
    expect(http.post).toHaveBeenCalledWith('/hr/positions', { name: 'A' })
  })

  it('puts an update to the item path', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updatePosition(7, { name: 'A' })
    expect(http.put).toHaveBeenCalledWith('/hr/positions/7', { name: 'A' })
  })

  it('puts deactivate and reactivate to their paths', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivatePosition(7)
    await reactivatePosition(7)
    expect(http.put).toHaveBeenNthCalledWith(1, '/hr/positions/7/deactivate')
    expect(http.put).toHaveBeenNthCalledWith(2, '/hr/positions/7/reactivate')
  })

  it('deletes the record', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePosition(7)
    expect(http.delete).toHaveBeenCalledWith('/hr/positions/7')
  })

  it('rejects a bad id before any request', async () => {
    await expect(updatePosition(0, {})).rejects.toThrow(ID_MESSAGE)
    await expect(deletePosition('7')).rejects.toThrow(ID_MESSAGE)
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
