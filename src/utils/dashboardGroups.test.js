import { describe, expect, it } from 'vitest'
import {
  DASHBOARD_GROUPS,
  DASHBOARD_GROUP_STATUS,
  findDashboardGroup,
  isDashboardGroupEmpty,
  listVisibleDashboardGroups,
  readDashboardGroupErrorMessage,
  readDashboardGroupPayload,
  resolveDashboardGroupStatus,
} from '@/utils/dashboardGroups.js'

const ALL_GROUP_KEYS = ['attendance', 'enrollment', 'collections', 'accounting']

const ZERO_ATTENDANCE = {
  summary: { enrolled: 0, present: 0, late: 0, not_yet_scanned: 0 },
  scans_per_hour: [{ hour: 6, scan_count: 0 }, { hour: 7, scan_count: 0 }],
  latest_scans: [],
}
const ZERO_ENROLLMENT = {
  enrolled_count: 0,
  by_grade_level: [{ grade_level: { id: 1, name: 'Grade 7' }, program: null, enrolled_count: 0 }],
  recent_enrollment_count: 0,
  students_on_hold: 0,
}
const ZERO_OWN_COLLECTIONS = { scope: 'own', today: { count: 0, total: '0.00' }, open_total: '0.00' }
const ZERO_SCHOOL_COLLECTIONS = {
  scope: 'school',
  today: { count: 0, total: '0.00' },
  month: { from: '2026-12-01', count: 0, total: '0.00' },
  daily: [{ date: '2026-12-10', count: 0, total: '0.00' }],
  outstanding_ar: '0.00',
  government_claims_outstanding: '0.00',
}
const ZERO_ACCOUNTING = {
  cash_on_hand: { is_mapped: false, account: null, balance: null },
  cash_in_bank: { is_mapped: true, account: { id: 2, code: '1020', name: 'Bank' }, balance: '0.00' },
  vouchers_awaiting_approval: { count: 0, gross_total: '0.00', net_total: '0.00' },
  vouchers_awaiting_release: { count: 0, gross_total: '0.00', net_total: '0.00' },
  unposted_event_count: 0,
  undeposited_closeouts: { count: 0, total: '0.00' },
  draft_journal_entry_count: 0,
}

describe('dashboard groups', () => {
  it('lists the four groups in order', () => {
    expect(DASHBOARD_GROUPS.map((dashboardGroup) => dashboardGroup.key)).toEqual(ALL_GROUP_KEYS)
    expect(DASHBOARD_GROUPS.every((dashboardGroup) => dashboardGroup.responseKey === dashboardGroup.key)).toBe(true)
  })

  it('admin sees all four', () => {
    expect(listVisibleDashboardGroups(['admin'])).toEqual(ALL_GROUP_KEYS)
  })

  it('registrar sees attendance and enrollment', () => {
    expect(listVisibleDashboardGroups(['registrar'])).toEqual(['attendance', 'enrollment'])
  })

  it('cashier sees collections only', () => {
    expect(listVisibleDashboardGroups(['cashier'])).toEqual(['collections'])
  })

  it('accountant sees collections and accounting', () => {
    expect(listVisibleDashboardGroups(['accountant'])).toEqual(['collections', 'accounting'])
  })

  it('teacher sees attendance only', () => {
    expect(listVisibleDashboardGroups(['teacher'])).toEqual(['attendance'])
  })

  it('student, parent, empty and null roles see nothing', () => {
    expect(listVisibleDashboardGroups(['student'])).toEqual([])
    expect(listVisibleDashboardGroups(['parent'])).toEqual([])
    expect(listVisibleDashboardGroups([])).toEqual([])
    expect(listVisibleDashboardGroups(null)).toEqual([])
  })

  it('a multi-role user sees the union in catalog order', () => {
    expect(listVisibleDashboardGroups(['cashier', 'registrar'])).toEqual(['attendance', 'enrollment', 'collections'])
    expect(listVisibleDashboardGroups(['teacher', 'accountant'])).toEqual(['attendance', 'collections', 'accounting'])
  })

  it('findDashboardGroup returns null for an unknown key', () => {
    expect(findDashboardGroup('attendance').title).toBe('Attendance today')
    expect(findDashboardGroup('payroll')).toBeNull()
  })

  it('readDashboardGroupPayload returns the wrapped object', () => {
    const attendance = { scope: 'all' }
    expect(readDashboardGroupPayload('attendance', { attendance })).toBe(attendance)
  })

  it('readDashboardGroupPayload returns null for a missing key, null, an array or a string body', () => {
    expect(readDashboardGroupPayload('attendance', { enrollment: {} })).toBeNull()
    expect(readDashboardGroupPayload('attendance', { attendance: null })).toBeNull()
    expect(readDashboardGroupPayload('attendance', { attendance: [] })).toBeNull()
    expect(readDashboardGroupPayload('attendance', null)).toBeNull()
    expect(readDashboardGroupPayload('attendance', 'oops')).toBeNull()
    expect(readDashboardGroupPayload('payroll', { payroll: {} })).toBeNull()
  })

  it('status is loading only while loading without a payload', () => {
    const payload = { scope: 'all' }
    expect(resolveDashboardGroupStatus('attendance', { isLoading: true, errorMessage: '', payload: null })).toBe(
      DASHBOARD_GROUP_STATUS.LOADING,
    )
    expect(resolveDashboardGroupStatus('attendance', { isLoading: true, errorMessage: '', payload })).toBe(
      DASHBOARD_GROUP_STATUS.READY,
    )
  })

  it('status is error when an error message is set', () => {
    expect(resolveDashboardGroupStatus('attendance', { isLoading: false, errorMessage: 'Boom', payload: null })).toBe(
      DASHBOARD_GROUP_STATUS.ERROR,
    )
    expect(readDashboardGroupErrorMessage({ response: { data: { message: 'Server error' } } })).toBe('Server error')
    expect(readDashboardGroupErrorMessage(new Error('Network Error'))).toBe('Could not load this group. Try again.')
    expect(readDashboardGroupErrorMessage({ response: { data: { message: '' } } })).toBe('Could not load this group. Try again.')
  })

  it('status is empty for a zero payload and ready otherwise', () => {
    expect(resolveDashboardGroupStatus('attendance', { isLoading: false, errorMessage: '', payload: ZERO_ATTENDANCE })).toBe(
      DASHBOARD_GROUP_STATUS.EMPTY,
    )
    const busyPayload = { ...ZERO_ATTENDANCE, summary: { ...ZERO_ATTENDANCE.summary, present: 2 } }
    expect(resolveDashboardGroupStatus('attendance', { isLoading: false, errorMessage: '', payload: busyPayload })).toBe(
      DASHBOARD_GROUP_STATUS.READY,
    )
  })

  it('attendance is empty only when the summary, every hour and latest scans are zero', () => {
    expect(isDashboardGroupEmpty('attendance', ZERO_ATTENDANCE)).toBe(true)
    const withHour = { ...ZERO_ATTENDANCE, scans_per_hour: [{ hour: 6, scan_count: 1 }] }
    expect(isDashboardGroupEmpty('attendance', withHour)).toBe(false)
    const withScan = { ...ZERO_ATTENDANCE, latest_scans: [{ id: 1 }] }
    expect(isDashboardGroupEmpty('attendance', withScan)).toBe(false)
    const withNotYet = { ...ZERO_ATTENDANCE, summary: { ...ZERO_ATTENDANCE.summary, not_yet_scanned: 4 } }
    expect(isDashboardGroupEmpty('attendance', withNotYet)).toBe(false)
  })

  it('enrollment is empty only when all counts and every grade row are zero', () => {
    expect(isDashboardGroupEmpty('enrollment', ZERO_ENROLLMENT)).toBe(true)
    expect(isDashboardGroupEmpty('enrollment', { ...ZERO_ENROLLMENT, students_on_hold: 1 })).toBe(false)
    const withGradeRow = {
      ...ZERO_ENROLLMENT,
      by_grade_level: [{ grade_level: { id: 1, name: 'Grade 7' }, program: null, enrolled_count: 2 }],
    }
    expect(isDashboardGroupEmpty('enrollment', withGradeRow)).toBe(false)
  })

  it('collections is empty for zero own and zero school payloads, and not empty for `today: { count: 0, total: \'0.01\' }`', () => {
    expect(isDashboardGroupEmpty('collections', ZERO_OWN_COLLECTIONS)).toBe(true)
    expect(isDashboardGroupEmpty('collections', ZERO_SCHOOL_COLLECTIONS)).toBe(true)
    const withCents = { ...ZERO_SCHOOL_COLLECTIONS, today: { count: 0, total: '0.01' } }
    expect(isDashboardGroupEmpty('collections', withCents)).toBe(false)
    expect(isDashboardGroupEmpty('collections', { ...ZERO_OWN_COLLECTIONS, open_total: '5.00' })).toBe(false)
  })

  it('accounting treats a null or unmapped balance as zero and any count as non-empty', () => {
    expect(isDashboardGroupEmpty('accounting', ZERO_ACCOUNTING)).toBe(true)
    expect(isDashboardGroupEmpty('accounting', { ...ZERO_ACCOUNTING, draft_journal_entry_count: 1 })).toBe(false)
    const negativeBalance = {
      ...ZERO_ACCOUNTING,
      cash_in_bank: { is_mapped: true, account: { id: 2, code: '1020', name: 'Bank' }, balance: '-300.00' },
    }
    expect(isDashboardGroupEmpty('accounting', negativeBalance)).toBe(false)
    expect(isDashboardGroupEmpty('payroll', {})).toBe(false)
  })
})
