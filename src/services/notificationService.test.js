import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import { fetchMyNotifications, markAllNotificationsRead, markNotificationRead } from '@/services/notificationService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), put: vi.fn() },
}))

const NOTIFICATION_ID = '0b8c1c1e-6f43-4a39-9d57-3c1f9b1a2e10'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('notificationService', () => {
  it('lists notifications with the params unchanged', async () => {
    http.get.mockResolvedValue({ data: { notifications: [], unread_count: 0 } })
    await expect(fetchMyNotifications({ page: 2, unread: 1 })).resolves.toEqual({ notifications: [], unread_count: 0 })
    expect(http.get).toHaveBeenCalledWith('/me/notifications', { params: { page: 2, unread: 1 } })
  })

  it('marks one notification read', async () => {
    http.put.mockResolvedValue({ data: { unread_count: 1 } })
    await expect(markNotificationRead(NOTIFICATION_ID)).resolves.toEqual({ unread_count: 1 })
    expect(http.put).toHaveBeenCalledWith(`/me/notifications/${NOTIFICATION_ID}/read`)
  })

  it('rejects a bad uuid before any request', async () => {
    await expect(markNotificationRead('12')).rejects.toThrow('A valid notification id is required.')
    await expect(markNotificationRead(5)).rejects.toThrow('A valid notification id is required.')
    expect(http.put).not.toHaveBeenCalled()
  })

  it('marks every notification read', async () => {
    http.put.mockResolvedValue({ data: { unread_count: 0 } })
    await expect(markAllNotificationsRead()).resolves.toEqual({ unread_count: 0 })
    expect(http.put).toHaveBeenCalledWith('/me/notifications/read-all')
  })
})
