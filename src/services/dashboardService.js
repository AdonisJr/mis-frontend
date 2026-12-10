import http from '@/services/http.js'

const DASHBOARD_ATTENDANCE_PATH = '/dashboard/attendance'
const DASHBOARD_ENROLLMENT_PATH = '/dashboard/enrollment'
const DASHBOARD_COLLECTIONS_PATH = '/dashboard/collections'
const DASHBOARD_ACCOUNTING_PATH = '/dashboard/accounting'

export async function fetchDashboardAttendance() {
  const response = await http.get(DASHBOARD_ATTENDANCE_PATH)
  return response.data
}

export async function fetchDashboardEnrollment() {
  const response = await http.get(DASHBOARD_ENROLLMENT_PATH)
  return response.data
}

export async function fetchDashboardCollections() {
  const response = await http.get(DASHBOARD_COLLECTIONS_PATH)
  return response.data
}

export async function fetchDashboardAccounting() {
  const response = await http.get(DASHBOARD_ACCOUNTING_PATH)
  return response.data
}
