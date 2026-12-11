import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createPayItemType,
  deletePayItemType,
  fetchAccountOptions,
  fetchPayItemTypes,
  updatePayItemType,
} from '@/services/payItemTypeService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('payItemTypeService', () => {
  it('lists types with the kind param', async () => {
    http.get.mockResolvedValue({ data: { pay_item_types: [] } })
    await expect(fetchPayItemTypes({ kind: 'deduction' })).resolves.toEqual({ pay_item_types: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/pay-item-types', { params: { kind: 'deduction' } })
  })

  it('sends no page when listing without params', async () => {
    http.get.mockResolvedValue({ data: { pay_item_types: [] } })
    await fetchPayItemTypes({})
    const sentParams = http.get.mock.calls[0][1].params
    expect(sentParams).not.toHaveProperty('page')
  })

  it('creates a type', async () => {
    http.post.mockResolvedValue({ data: { pay_item_type: { id: 1 } } })
    await expect(createPayItemType({ code: 'RICE' })).resolves.toEqual({ pay_item_type: { id: 1 } })
    expect(http.post).toHaveBeenCalledWith('/hr/pay-item-types', { code: 'RICE' })
  })

  it('updates a type', async () => {
    http.put.mockResolvedValue({ data: { pay_item_type: { id: 4 } } })
    await updatePayItemType(4, { code: 'RICE' })
    expect(http.put).toHaveBeenCalledWith('/hr/pay-item-types/4', { code: 'RICE' })
  })

  it('deletes a type', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePayItemType(4)
    expect(http.delete).toHaveBeenCalledWith('/hr/pay-item-types/4')
  })

  it('fetches the account options with no params', async () => {
    http.get.mockResolvedValue({ data: { account_options: [] } })
    await expect(fetchAccountOptions()).resolves.toEqual({ account_options: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/account-options')
  })

  it('rejects a bad id before any request', async () => {
    await expect(updatePayItemType(0, {})).rejects.toThrow('A valid pay item type id is required.')
    await expect(deletePayItemType('4')).rejects.toThrow('A valid pay item type id is required.')
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
