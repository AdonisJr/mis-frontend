import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createHrDocumentType,
  deactivateHrDocumentType,
  deleteHrDocumentType,
  fetchAllHrDocumentTypes,
  fetchHrDocumentTypes,
  reactivateHrDocumentType,
  updateHrDocumentType,
} from '@/services/hrDocumentTypeService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid document type id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchHrDocumentTypes', () => {
  it('passes the params through unchanged', async () => {
    http.get.mockResolvedValue({ data: { document_types: [] } })
    await expect(fetchHrDocumentTypes({ page: 2, status: 'active' })).resolves.toEqual({ document_types: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/document-types', { params: { page: 2, status: 'active' } })
  })
})

describe('fetchAllHrDocumentTypes', () => {
  it('merges every page into one list', async () => {
    http.get.mockImplementation((_path, { params }) =>
      Promise.resolve({ data: { document_types: [{ id: params.page }], meta: { last_page: 3 } } }),
    )
    const mergedList = await fetchAllHrDocumentTypes({ status: 'active' })
    expect(mergedList).toEqual({ document_types: [{ id: 1 }, { id: 2 }, { id: 3 }] })
    expect(http.get).toHaveBeenCalledTimes(3)
    expect(http.get).toHaveBeenCalledWith('/hr/document-types', { params: { status: 'active', page: 3 } })
  })
})

describe('write calls', () => {
  it('posts a new record', async () => {
    http.post.mockResolvedValue({ data: { id: 7 } })
    await expect(createHrDocumentType({ name: 'A' })).resolves.toEqual({ id: 7 })
    expect(http.post).toHaveBeenCalledWith('/hr/document-types', { name: 'A' })
  })

  it('puts an update to the item path', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updateHrDocumentType(7, { name: 'A' })
    expect(http.put).toHaveBeenCalledWith('/hr/document-types/7', { name: 'A' })
  })

  it('puts deactivate and reactivate to their paths', async () => {
    http.put.mockResolvedValue({ data: {} })
    await deactivateHrDocumentType(7)
    await reactivateHrDocumentType(7)
    expect(http.put).toHaveBeenNthCalledWith(1, '/hr/document-types/7/deactivate')
    expect(http.put).toHaveBeenNthCalledWith(2, '/hr/document-types/7/reactivate')
  })

  it('deletes the record', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteHrDocumentType(7)
    expect(http.delete).toHaveBeenCalledWith('/hr/document-types/7')
  })

  it('rejects a bad id before any request', async () => {
    await expect(updateHrDocumentType(0, {})).rejects.toThrow(ID_MESSAGE)
    await expect(deleteHrDocumentType('7')).rejects.toThrow(ID_MESSAGE)
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
