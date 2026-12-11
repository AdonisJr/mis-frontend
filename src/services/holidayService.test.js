import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import { createHoliday, deleteHoliday, fetchHolidays, updateHoliday } from '@/services/holidayService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('holidayService', () => {
  it('lists holidays with the params', async () => {
    http.get.mockResolvedValue({ data: { holidays: [] } })
    await expect(fetchHolidays({ year: 2030, type: 'regular' })).resolves.toEqual({ holidays: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/holidays', { params: { year: 2030, type: 'regular' } })
  })

  it('creates a holiday', async () => {
    http.post.mockResolvedValue({ data: { holiday: { id: 1 } } })
    await createHoliday({ date: '2030-09-13', name: 'Fiesta', type: 'regular' })
    expect(http.post).toHaveBeenCalledWith('/hr/holidays', { date: '2030-09-13', name: 'Fiesta', type: 'regular' })
  })

  it('updates and deletes a holiday', async () => {
    http.put.mockResolvedValue({ data: {} })
    http.delete.mockResolvedValue({ data: '' })
    await updateHoliday(4, { name: 'Fiesta' })
    await deleteHoliday(4)
    expect(http.put).toHaveBeenCalledWith('/hr/holidays/4', { name: 'Fiesta' })
    expect(http.delete).toHaveBeenCalledWith('/hr/holidays/4')
  })

  it('rejects a bad id before any request', async () => {
    await expect(updateHoliday(0, {})).rejects.toThrow('A valid holiday id is required.')
    await expect(deleteHoliday('4')).rejects.toThrow('A valid holiday id is required.')
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
