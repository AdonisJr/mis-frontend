import http from '@/services/http.js'

const NOTIFICATIONS_PATH = '/me/notifications'
const READ_SEGMENT = '/read'
const READ_ALL_PATH = '/me/notifications/read-all'
const INVALID_NOTIFICATION_ID_MESSAGE = 'A valid notification id is required.'
const NOTIFICATION_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function buildReadPath(notificationId) {
  if (typeof notificationId !== 'string' || !NOTIFICATION_ID_PATTERN.test(notificationId)) {
    throw new Error(INVALID_NOTIFICATION_ID_MESSAGE)
  }
  return `${NOTIFICATIONS_PATH}/${notificationId}${READ_SEGMENT}`
}

export async function fetchMyNotifications(listParams) {
  const response = await http.get(NOTIFICATIONS_PATH, { params: listParams })
  return response.data
}

export async function markNotificationRead(notificationId) {
  const response = await http.put(buildReadPath(notificationId))
  return response.data
}

export async function markAllNotificationsRead() {
  const response = await http.put(READ_ALL_PATH)
  return response.data
}
