import { describe, it, expect } from 'vitest'
import {
  buildEmployeeEnrollmentRows,
  buildEnrollmentDeleteMessage,
  buildPlanEnrollmentRows,
  formatCoveredDependents,
  getEnrollmentStatusChip,
} from '@/utils/benefitEnrollmentDisplay.js'

const ENROLLMENT = {
  id: 9,
  employee: { id: 3, employee_no: 'E-3', last_name: 'Cruz', first_name: 'Jo' },
  benefit_plan: { id: 4, provider: 'Maxicare', name: 'Gold', is_active: true },
  member_no: null,
  effective_date: '2026-01-01',
  end_date: null,
  status: 'active',
  covered_dependents: [],
  monthly_premium: '3900.00',
  employee_share: '1560.00',
  employer_share: '2340.00',
}

describe('benefitEnrollmentDisplay', () => {
  it('chips the statuses and keeps an unknown one raw', () => {
    expect(getEnrollmentStatusChip('active').colorClass).toBe('bg-success-soft text-success')
    expect(getEnrollmentStatusChip('ended')).toEqual({ label: 'Ended', colorClass: 'bg-neutral-soft text-neutral' })
    expect(getEnrollmentStatusChip('paused').label).toBe('paused')
  })

  it('lists the covered dependents', () => {
    const covered = [
      { last_name: 'Reyes', first_name: 'Ana', relationship: 'child' },
      { last_name: 'Reyes', first_name: 'Ben', relationship: 'spouse' },
    ]
    expect(formatCoveredDependents(covered)).toBe('Reyes, Ana (Child); Reyes, Ben (Spouse)')
    expect(formatCoveredDependents([])).toBe('None')
  })

  it('builds the employee and plan rows and the delete message', () => {
    const [employeeRow] = buildEmployeeEnrollmentRows([ENROLLMENT])
    expect(employeeRow).toMatchObject({ plan: 'Maxicare — Gold', premium: '₱3,900.00', member_no: '—', canEnd: true })
    const [planRow] = buildPlanEnrollmentRows([{ ...ENROLLMENT, status: 'ended', end_date: '2026-06-30' }])
    expect(planRow).toMatchObject({ employee: 'Cruz, Jo', dates: 'Jan 1, 2026 – Jun 30, 2026', canEnd: false })
    expect(planRow.to).toEqual({ name: 'EmployeeDetail', params: { employeeId: '3' }, query: { tab: 'benefits' } })
    expect(buildEnrollmentDeleteMessage(ENROLLMENT)).toBe(
      'Delete the Maxicare — Gold enrollment? Use this only for an enrollment made by mistake; one already in an approved payroll run must be ended instead.',
    )
  })
})
