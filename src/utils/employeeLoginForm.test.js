import { describe, it, expect } from 'vitest'
import {
  EMAIL_REQUIRED_MESSAGE,
  EMAIL_TOO_LONG_MESSAGE,
  buildEmployeeLoginPayload,
  createEmployeeLoginForm,
  findEmployeeLoginEmailErrors,
  findEmployeeLoginRoleErrors,
  mapEmployeeLoginErrors,
} from '@/utils/employeeLoginForm.js'
import { EMAIL_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { ROLES_REQUIRED_MESSAGE } from '@/utils/employeeForm.js'

describe('employeeLoginForm', () => {
  it('prefills the personal email and the employee role', () => {
    expect(createEmployeeLoginForm({ personal_email: 'a@b.co' })).toEqual({ email: 'a@b.co', roles: ['employee'] })
    expect(createEmployeeLoginForm({ personal_email: null })).toEqual({ email: '', roles: ['employee'] })
  })

  it('checks the email rules', () => {
    const withEmail = { personal_email: 'p@q.co' }
    const withoutEmail = { personal_email: null }
    expect(findEmployeeLoginEmailErrors({ email: ' ' }, withoutEmail)).toEqual({ email: [EMAIL_REQUIRED_MESSAGE] })
    expect(findEmployeeLoginEmailErrors({ email: '' }, withEmail)).toEqual({})
    expect(findEmployeeLoginEmailErrors({ email: 'nope' }, withEmail)).toEqual({ email: [EMAIL_MESSAGE] })
    const longEmail = `${'a'.repeat(255 - 5)}@b.co`
    expect(findEmployeeLoginEmailErrors({ email: longEmail }, withEmail)).toEqual({})
    expect(findEmployeeLoginEmailErrors({ email: `a${longEmail}` }, withEmail)).toEqual({ email: [EMAIL_TOO_LONG_MESSAGE] })
  })

  it('requires a role only when granting', () => {
    expect(findEmployeeLoginRoleErrors({ roles: [] }, false)).toEqual({})
    expect(findEmployeeLoginRoleErrors({ roles: [] }, true)).toEqual({ roles: [ROLES_REQUIRED_MESSAGE] })
    expect(findEmployeeLoginRoleErrors({ roles: ['employee'] }, true)).toEqual({})
  })

  it('builds the payload: hr sends no roles, admin sends roles, a blank email is omitted', () => {
    const loginForm = { email: ' a@b.co ', roles: ['employee', 'hr'] }
    expect(buildEmployeeLoginPayload(loginForm, false)).toEqual({ email: 'a@b.co' })
    expect(buildEmployeeLoginPayload(loginForm, true)).toEqual({ email: 'a@b.co', roles: ['hr', 'employee'] })
    expect(buildEmployeeLoginPayload({ email: ' ', roles: ['employee'] }, true)).toEqual({ roles: ['employee'] })
  })

  it('folds roles.N errors into roles', () => {
    expect(mapEmployeeLoginErrors({ 'roles.0': ['Bad.'], 'roles.1': ['Worse.'], email: ['Taken.'] })).toEqual({
      roles: ['Bad.', 'Worse.'],
      email: ['Taken.'],
    })
    expect(mapEmployeeLoginErrors(undefined)).toEqual({})
  })
})
