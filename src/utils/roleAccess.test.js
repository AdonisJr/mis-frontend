import { describe, it, expect } from 'vitest'
import {
  EMPLOYEE_ROLES,
  STAFF_ROLES,
  findLandingRouteName,
  hasAnyAllowedRole,
} from '@/utils/roleAccess.js'

describe('role lists', () => {
  it('keeps the staff roles unchanged and adds accountant, hr and teacher to the employee roles', () => {
    expect(STAFF_ROLES).toEqual(['admin', 'registrar', 'cashier'])
    expect(EMPLOYEE_ROLES).toEqual(['admin', 'registrar', 'cashier', 'accountant', 'hr', 'employee', 'teacher'])
  })
})

describe('findLandingRouteName', () => {
  it('lands every single employee role on the Dashboard', () => {
    for (const employeeRole of EMPLOYEE_ROLES) {
      expect(findLandingRouteName([employeeRole])).toBe('Dashboard')
    }
  })

  it('lands an employee-only user on the Dashboard', () => {
    expect(findLandingRouteName(['employee'])).toBe('Dashboard')
  })

  it('lands an hr-only user on the Dashboard', () => {
    expect(findLandingRouteName(['hr'])).toBe('Dashboard')
  })

  it('lands a multi-role user on the Dashboard', () => {
    expect(findLandingRouteName(['teacher', 'registrar'])).toBe('Dashboard')
    expect(findLandingRouteName(['cashier', 'accountant'])).toBe('Dashboard')
  })

  it('lands students and parents nowhere', () => {
    expect(findLandingRouteName(['student'])).toBeNull()
    expect(findLandingRouteName(['parent'])).toBeNull()
    expect(findLandingRouteName(['student', 'parent'])).toBeNull()
  })

  it('returns null without a known role or a list', () => {
    expect(findLandingRouteName([])).toBeNull()
    expect(findLandingRouteName(['janitor'])).toBeNull()
    expect(findLandingRouteName(null)).toBeNull()
  })
})

describe('hasAnyAllowedRole', () => {
  it('matches any allowed role and refuses empty or non-array input', () => {
    expect(hasAnyAllowedRole(['teacher', 'registrar'], ['admin', 'registrar'])).toBe(true)
    expect(hasAnyAllowedRole(['teacher'], ['admin', 'registrar'])).toBe(false)

    expect(hasAnyAllowedRole(['admin'], [])).toBe(false)
    expect(hasAnyAllowedRole(['admin'], undefined)).toBe(false)

    expect(hasAnyAllowedRole(null, ['admin'])).toBe(false)
    expect(hasAnyAllowedRole('admin', ['admin'])).toBe(false)
  })
})
