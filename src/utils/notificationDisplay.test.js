import { describe, it, expect } from 'vitest'
import {
  NOTIFICATION_KIND_LABELS,
  NOTIFICATION_KIND_ROUTE_NAMES,
  buildNotificationParams,
  buildNotificationRows,
  createNotificationFilters,
  formatUnreadText,
} from '@/utils/notificationDisplay.js'

describe('notificationDisplay', () => {
  it('labels the performance review kind and links it to My reviews', () => {
    expect(NOTIFICATION_KIND_LABELS.performance_review).toBe('Performance review')
    expect(NOTIFICATION_KIND_ROUTE_NAMES.performance_review).toBe('MyReviews')
  })

  it('labels every kind and links it to a Me page', () => {
    expect(NOTIFICATION_KIND_LABELS.payslip).toBe('Payslip')
    expect(NOTIFICATION_KIND_ROUTE_NAMES).toEqual({
      leave_request: 'MyLeave',
      time_correction: 'MyTime',
      overtime_request: 'MyTime',
      change_request: 'MyProfile',
      payslip: 'MyPayslips',
      performance_review: 'MyReviews',
    })
  })

  it('builds rows with unread flag, time and a null route for an unknown kind', () => {
    const notificationRows = buildNotificationRows([
      { id: 'a', kind: 'leave_request', title: 'Request approved', body: 'Body', read_at: null, created_at: '2027-01-04T01:00:00Z' },
      { id: 'b', kind: 'mystery', title: 'T', body: 'B', read_at: '2027-01-05T00:00:00Z', created_at: '2027-01-04T01:00:00Z' },
    ])
    expect(notificationRows[0]).toMatchObject({ id: 'a', isUnread: true, routeName: 'MyLeave', kindText: 'Leave request' })
    expect(notificationRows[0].timeText).not.toBe('—')
    expect(notificationRows[1]).toMatchObject({ isUnread: false, routeName: null, kindText: '' })
  })

  it('sends unread as 1 or leaves it out', () => {
    expect(createNotificationFilters()).toEqual({ isUnreadOnly: false, page: 1 })
    expect(buildNotificationParams({ isUnreadOnly: false, page: 2 })).toEqual({ page: 2 })
    expect(buildNotificationParams({ isUnreadOnly: true, page: 3 })).toEqual({ page: 3, unread: 1 })
    expect(buildNotificationParams({ isUnreadOnly: true, page: 0 })).toEqual({ page: 1, unread: 1 })
  })

  it('words the unread count', () => {
    expect(formatUnreadText(0)).toBe('No unread notifications')
    expect(formatUnreadText(1)).toBe('1 unread')
    expect(formatUnreadText(3)).toBe('3 unread')
    expect(formatUnreadText(undefined)).toBe('No unread notifications')
  })

  it('returns no rows for a non-array', () => {
    expect(buildNotificationRows(null)).toEqual([])
  })
})
