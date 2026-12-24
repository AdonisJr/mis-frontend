import { findPasswordFormErrors } from '@/utils/employeeForm.js'

export const PASSWORD_MAX_LENGTH = 255
export const CURRENT_PASSWORD_REQUIRED_MESSAGE = 'Enter your current password.'
export const PASSWORD_TOO_LONG_MESSAGE = `Password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`
export const PASSWORD_SAME_MESSAGE = 'The new password must be different from the current password.'

// passwords are never trimmed — the server sees them as typed
function toPasswordText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue)
}

export function createEmptyStaffPasswordForm() {
  return { current_password: '', password: '', password_confirmation: '' }
}

function findNewPasswordErrors(passwordForm) {
  const newPasswordErrors = findPasswordFormErrors(passwordForm)
  const newPassword = toPasswordText(passwordForm?.password)
  if (newPassword.length > PASSWORD_MAX_LENGTH) {
    newPasswordErrors.password = [PASSWORD_TOO_LONG_MESSAGE]
  }
  if (newPasswordErrors.password === undefined && newPassword === toPasswordText(passwordForm?.current_password)) {
    newPasswordErrors.password = [PASSWORD_SAME_MESSAGE]
  }
  return newPasswordErrors
}

export function findStaffPasswordFormErrors(passwordForm) {
  const passwordErrors = findNewPasswordErrors(passwordForm)
  if (toPasswordText(passwordForm?.current_password) === '') {
    passwordErrors.current_password = [CURRENT_PASSWORD_REQUIRED_MESSAGE]
  }
  return passwordErrors
}

export function buildStaffPasswordPayload(passwordForm) {
  return {
    current_password: toPasswordText(passwordForm?.current_password),
    password: toPasswordText(passwordForm?.password),
    password_confirmation: toPasswordText(passwordForm?.password_confirmation),
  }
}
