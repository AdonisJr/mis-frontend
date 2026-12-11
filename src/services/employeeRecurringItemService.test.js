import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createRecurringItem,
  deleteRecurringItem,
  fetchRecurringItems,
  updateRecurringItem,
} from '@/services/employeeRecurringItemService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employeeRecurringItemService', () => {
  it('lists the recurring items of an employee', async () => {
    http.get.mockResolvedValue({ data: { recurring_items: [] } })
    await expect(fetchRecurringItems(3)).resolves.toEqual({ recurring_items: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/3/recurring-items')
  })

  it('creates a recurring item', async () => {
    http.post.mockResolvedValue({ data: { recurring_item: { id: 7 } } })
    await expect(createRecurringItem(3, { amount: '1000.00' })).resolves.toEqual({ recurring_item: { id: 7 } })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/3/recurring-items', { amount: '1000.00' })
  })

  it('updates a recurring item', async () => {
    http.put.mockResolvedValue({ data: {} })
    await updateRecurringItem(7, { amount: '500.00' })
    expect(http.put).toHaveBeenCalledWith('/hr/recurring-items/7', { amount: '500.00' })
  })

  it('deletes a recurring item', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteRecurringItem(7)
    expect(http.delete).toHaveBeenCalledWith('/hr/recurring-items/7')
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchRecurringItems(0)).rejects.toThrow('A valid employee id is required.')
    await expect(deleteRecurringItem('7')).rejects.toThrow('A valid recurring item id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
