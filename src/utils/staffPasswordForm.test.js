import { describe, it, expect } from 'vitest'
import {
  CURRENT_PASSWORD_REQUIRED_MESSAGE,
  PASSWORD_SAME_MESSAGE,
  PASSWORD_TOO_LONG_MESSAGE,
  buildStaffPasswordPayload,
  createEmptyStaffPasswordForm,
  findStaffPasswordFormErrors,
} from '@/utils/staffPasswordForm.js'
import { PASSWORD_LENGTH_MESSAGE, PASSWORD_MISMATCH_MESSAGE } from '@/utils/employeeForm.js'

function buildForm(overrides) {
  return { current_password: 'oldpassword', password: 'newpassword', password_confirmation: 'newpassword', ...overrides }
}

describe('staffPasswordForm', () => {
  it('starts empty and a valid form has no errors', () => {
    expect(createEmptyStaffPasswordForm()).toEqual({ current_password: '', password: '', password_confirmation: '' })
    expect(findStaffPasswordFormErrors(buildForm({}))).toEqual({})
  })

  it('requires the current password and refuses the same new password', () => {
    expect(findStaffPasswordFormErrors(buildForm({ current_password: '' })).current_password).toEqual([
      CURRENT_PASSWORD_REQUIRED_MESSAGE,
    ])
    const sameErrors = findStaffPasswordFormErrors(buildForm({ current_password: 'newpassword' }))
    expect(sameErrors.password).toEqual([PASSWORD_SAME_MESSAGE])
  })

  it('checks both sides of the 8 and 255 limits and the confirmation', () => {
    expect(findStaffPasswordFormErrors(buildForm({ password: 'a'.repeat(7), password_confirmation: 'a'.repeat(7) })).password).toEqual([
      PASSWORD_LENGTH_MESSAGE,
    ])
    expect(findStaffPasswordFormErrors(buildForm({ password: 'a'.repeat(8), password_confirmation: 'a'.repeat(8) }))).toEqual({})
    expect(findStaffPasswordFormErrors(buildForm({ password: 'a'.repeat(255), password_confirmation: 'a'.repeat(255) }))).toEqual({})
    expect(findStaffPasswordFormErrors(buildForm({ password: 'a'.repeat(256), password_confirmation: 'a'.repeat(256) })).password).toEqual([
      PASSWORD_TOO_LONG_MESSAGE,
    ])
    expect(findStaffPasswordFormErrors(buildForm({ password_confirmation: 'other-pass' })).password_confirmation).toEqual([
      PASSWORD_MISMATCH_MESSAGE,
    ])
  })

  it('builds the payload untrimmed with the exact keys', () => {
    const passwordPayload = buildStaffPasswordPayload(buildForm({ password: ' spaced pass ', password_confirmation: ' spaced pass ' }))
    expect(passwordPayload).toEqual({
      current_password: 'oldpassword',
      password: ' spaced pass ',
      password_confirmation: ' spaced pass ',
    })
  })
})
