import {
  DASHBOARD_ACCOUNTING_ROLES,
  DASHBOARD_ATTENDANCE_ROLES,
  DASHBOARD_COLLECTIONS_ROLES,
  DASHBOARD_ENROLLMENT_ROLES,
} from '@/routeRoles.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { hasAnyAllowedRole } from '@/utils/roleAccess.js'

export const ATTENDANCE_GROUP_KEY = 'attendance'
export const ENROLLMENT_GROUP_KEY = 'enrollment'
export const COLLECTIONS_GROUP_KEY = 'collections'
export const ACCOUNTING_GROUP_KEY = 'accounting'

export const DASHBOARD_GROUP_STATUS = Object.freeze({
  LOADING: 'loading',
  ERROR: 'error',
  EMPTY: 'empty',
  READY: 'ready',
})

export const UNEXPECTED_RESPONSE_MESSAGE = 'The server sent an unexpected response.'
const FALLBACK_ERROR_MESSAGE = 'Could not load this group. Try again.'
const OWN_COLLECTIONS_SCOPE = 'own'

export const DASHBOARD_GROUPS = Object.freeze([
  Object.freeze({
    key: ATTENDANCE_GROUP_KEY,
    title: 'Attendance today',
    responseKey: ATTENDANCE_GROUP_KEY,
    emptyMessage: 'No students or scans today.',
    roles: DASHBOARD_ATTENDANCE_ROLES,
  }),
  Object.freeze({
    key: ENROLLMENT_GROUP_KEY,
    title: 'Enrollment',
    responseKey: ENROLLMENT_GROUP_KEY,
    emptyMessage: 'No enrollments in the active school year.',
    roles: DASHBOARD_ENROLLMENT_ROLES,
  }),
  Object.freeze({
    key: COLLECTIONS_GROUP_KEY,
    title: 'Collections & receivables',
    responseKey: COLLECTIONS_GROUP_KEY,
    emptyMessage: 'No collections or balances yet.',
    roles: DASHBOARD_COLLECTIONS_ROLES,
  }),
  Object.freeze({
    key: ACCOUNTING_GROUP_KEY,
    title: 'Accounting & approvals',
    responseKey: ACCOUNTING_GROUP_KEY,
    emptyMessage: 'Nothing to review and no cash balances yet.',
    roles: DASHBOARD_ACCOUNTING_ROLES,
  }),
])

export function findDashboardGroup(groupKey) {
  return DASHBOARD_GROUPS.find((dashboardGroup) => dashboardGroup.key === groupKey) ?? null
}

export function listVisibleDashboardGroups(userRoles) {
  return DASHBOARD_GROUPS.filter((dashboardGroup) => hasAnyAllowedRole(userRoles, dashboardGroup.roles)).map(
    (dashboardGroup) => dashboardGroup.key,
  )
}

function isPlainObject(candidate) {
  return candidate !== null && typeof candidate === 'object' && !Array.isArray(candidate)
}

export function readDashboardGroupPayload(groupKey, responseBody) {
  const dashboardGroup = findDashboardGroup(groupKey)
  if (dashboardGroup === null || !isPlainObject(responseBody)) return null
  const payload = responseBody[dashboardGroup.responseKey]
  return isPlainObject(payload) ? payload : null
}

export function readDashboardGroupErrorMessage(error) {
  const serverMessage = error?.response?.data?.message
  return typeof serverMessage === 'string' && serverMessage !== '' ? serverMessage : FALLBACK_ERROR_MESSAGE
}

function isCountZero(countValue) {
  return countValue === 0
}

function isAmountZero(amountValue) {
  if (amountValue === null || amountValue === undefined) return true
  // an invalid amount is shown as a dash, so it counts as nothing to report
  const signedCents = toSignedCents(amountValue)
  return signedCents === null || signedCents === 0
}

function listRows(rowList) {
  return Array.isArray(rowList) ? rowList : []
}

function isAttendanceEmpty(attendance) {
  const attendanceSummary = attendance.summary ?? {}
  const isSummaryEmpty = [
    attendanceSummary.enrolled,
    attendanceSummary.present,
    attendanceSummary.late,
    attendanceSummary.not_yet_scanned,
  ].every(isCountZero)
  const isEveryHourEmpty = listRows(attendance.scans_per_hour).every((hourRow) => isCountZero(hourRow?.scan_count))
  return isSummaryEmpty && isEveryHourEmpty && listRows(attendance.latest_scans).length === 0
}

function isEnrollmentEmpty(enrollment) {
  const areCountsEmpty = [
    enrollment.enrolled_count,
    enrollment.recent_enrollment_count,
    enrollment.students_on_hold,
  ].every(isCountZero)
  return areCountsEmpty && listRows(enrollment.by_grade_level).every((gradeRow) => isCountZero(gradeRow?.enrolled_count))
}

function isCountAndTotalEmpty(countAndTotal) {
  return isCountZero(countAndTotal?.count) && isAmountZero(countAndTotal?.total)
}

function isOwnCollectionsEmpty(collections) {
  return isCountAndTotalEmpty(collections.today) && isAmountZero(collections.open_total)
}

function isSchoolCollectionsEmpty(collections) {
  const isPeriodEmpty = isCountAndTotalEmpty(collections.today) && isCountAndTotalEmpty(collections.month)
  const areReceivablesEmpty = isAmountZero(collections.outstanding_ar) && isAmountZero(collections.government_claims_outstanding)
  return isPeriodEmpty && areReceivablesEmpty && listRows(collections.daily).every(isCountAndTotalEmpty)
}

function isCollectionsEmpty(collections) {
  return collections.scope === OWN_COLLECTIONS_SCOPE ? isOwnCollectionsEmpty(collections) : isSchoolCollectionsEmpty(collections)
}

function isVoucherSummaryEmpty(voucherSummary) {
  return isCountZero(voucherSummary?.count) && isAmountZero(voucherSummary?.gross_total) && isAmountZero(voucherSummary?.net_total)
}

function isAccountingEmpty(accounting) {
  const areCashBalancesEmpty = isAmountZero(accounting.cash_on_hand?.balance) && isAmountZero(accounting.cash_in_bank?.balance)
  const areVouchersEmpty = isVoucherSummaryEmpty(accounting.vouchers_awaiting_approval) && isVoucherSummaryEmpty(accounting.vouchers_awaiting_release)
  const areCountsEmpty = isCountZero(accounting.unposted_event_count) && isCountZero(accounting.draft_journal_entry_count)
  return areCashBalancesEmpty && areVouchersEmpty && areCountsEmpty && isCountAndTotalEmpty(accounting.undeposited_closeouts)
}

const EMPTY_CHECKS = Object.freeze({
  [ATTENDANCE_GROUP_KEY]: isAttendanceEmpty,
  [ENROLLMENT_GROUP_KEY]: isEnrollmentEmpty,
  [COLLECTIONS_GROUP_KEY]: isCollectionsEmpty,
  [ACCOUNTING_GROUP_KEY]: isAccountingEmpty,
})

export function isDashboardGroupEmpty(groupKey, payload) {
  if (!Object.hasOwn(EMPTY_CHECKS, groupKey) || !isPlainObject(payload)) return false
  return EMPTY_CHECKS[groupKey](payload)
}

export function resolveDashboardGroupStatus(groupKey, groupState) {
  const { isLoading, errorMessage, payload } = groupState
  if (isLoading && payload === null) return DASHBOARD_GROUP_STATUS.LOADING
  if (errorMessage !== '') return DASHBOARD_GROUP_STATUS.ERROR
  if (payload === null) return DASHBOARD_GROUP_STATUS.LOADING
  return isDashboardGroupEmpty(groupKey, payload) ? DASHBOARD_GROUP_STATUS.EMPTY : DASHBOARD_GROUP_STATUS.READY
}
