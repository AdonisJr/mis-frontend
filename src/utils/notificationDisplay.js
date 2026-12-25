import {
  MY_LEAVE_ROUTE_NAME,
  MY_PAYSLIPS_ROUTE_NAME,
  MY_PROFILE_ROUTE_NAME,
  MY_REVIEWS_ROUTE_NAME,
  MY_TIME_ROUTE_NAME,
} from '@/routeNames.js'
import { FIRST_PAGE } from '@/utils/studentSearch.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

// Laravel's boolean rule refuses the string "true", so the unread filter is sent as 1
const UNREAD_PARAM_VALUE = 1

// mirrors be notification kinds
export const NOTIFICATION_KIND_LABELS = Object.freeze({
  leave_request: 'Leave request',
  time_correction: 'Time correction',
  overtime_request: 'Overtime request',
  change_request: 'Change request',
  payslip: 'Payslip',
  performance_review: 'Performance review',
})

export const NOTIFICATION_KIND_ROUTE_NAMES = Object.freeze({
  leave_request: MY_LEAVE_ROUTE_NAME,
  time_correction: MY_TIME_ROUTE_NAME,
  overtime_request: MY_TIME_ROUTE_NAME,
  change_request: MY_PROFILE_ROUTE_NAME,
  payslip: MY_PAYSLIPS_ROUTE_NAME,
  performance_review: MY_REVIEWS_ROUTE_NAME,
})

export function createNotificationFilters() {
  return { isUnreadOnly: false, page: FIRST_PAGE }
}

export function buildNotificationParams(notificationFilters) {
  const page = Number.isInteger(notificationFilters?.page) && notificationFilters.page >= FIRST_PAGE
    ? notificationFilters.page
    : FIRST_PAGE
  const notificationParams = { page }
  if (notificationFilters?.isUnreadOnly === true) notificationParams.unread = UNREAD_PARAM_VALUE
  return notificationParams
}

export function buildNotificationRows(notifications) {
  if (!Array.isArray(notifications)) return []
  return notifications.map((notification) => ({
    key: `notification-${notification.id}`,
    id: notification.id,
    title: notification.title,
    body: notification.body,
    kindText: NOTIFICATION_KIND_LABELS[notification.kind] ?? '',
    timeText: formatManilaTimestamp(notification.created_at),
    isUnread: notification.read_at === null,
    routeName: NOTIFICATION_KIND_ROUTE_NAMES[notification.kind] ?? null,
  }))
}

export function formatUnreadText(unreadCount) {
  const unreadNumber = Number(unreadCount)
  if (!Number.isInteger(unreadNumber) || unreadNumber <= 0) return 'No unread notifications'
  return `${unreadNumber} unread`
}
