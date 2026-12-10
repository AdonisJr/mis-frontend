import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fetchDashboardAccounting,
  fetchDashboardAttendance,
  fetchDashboardCollections,
  fetchDashboardEnrollment,
} from '@/services/dashboardService.js'
import http from '@/services/http.js'

vi.mock('@/services/http.js', () => ({ default: { get: vi.fn() } }))

describe('dashboardService', () => {
  beforeEach(() => {
    http.get.mockReset()
  })

  it('fetchDashboardAttendance gets /dashboard/attendance and returns the body', async () => {
    http.get.mockResolvedValue({ data: { attendance: { scope: 'all' } } })
    await expect(fetchDashboardAttendance()).resolves.toEqual({ attendance: { scope: 'all' } })
    expect(http.get).toHaveBeenCalledWith('/dashboard/attendance')
  })

  it('fetchDashboardEnrollment gets /dashboard/enrollment and returns the body', async () => {
    http.get.mockResolvedValue({ data: { enrollment: { enrolled_count: 3 } } })
    await expect(fetchDashboardEnrollment()).resolves.toEqual({ enrollment: { enrolled_count: 3 } })
    expect(http.get).toHaveBeenCalledWith('/dashboard/enrollment')
  })

  it('fetchDashboardCollections gets /dashboard/collections and returns the body', async () => {
    http.get.mockResolvedValue({ data: { collections: { scope: 'own' } } })
    await expect(fetchDashboardCollections()).resolves.toEqual({ collections: { scope: 'own' } })
    expect(http.get).toHaveBeenCalledWith('/dashboard/collections')
  })

  it('fetchDashboardAccounting gets /dashboard/accounting and returns the body', async () => {
    http.get.mockResolvedValue({ data: { accounting: { unposted_event_count: 0 } } })
    await expect(fetchDashboardAccounting()).resolves.toEqual({ accounting: { unposted_event_count: 0 } })
    expect(http.get).toHaveBeenCalledWith('/dashboard/accounting')
  })

  it('lets a failed request reject unchanged', async () => {
    const requestError = new Error('Network Error')
    http.get.mockRejectedValue(requestError)
    await expect(fetchDashboardAccounting()).rejects.toBe(requestError)
  })
})
