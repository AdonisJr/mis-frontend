import { EMAIL_MESSAGE, EMAIL_PATTERN } from '@/utils/hrEmployeeForm.js'
import { EMPLOYEE_ROLE_OPTIONS, ROLES_REQUIRED_MESSAGE } from '@/utils/employeeForm.js'

export const EMAIL_MAX_LENGTH = 255
export const EMAIL_REQUIRED_MESSAGE = 'Enter an email. The employee record has no personal email.'
export const EMAIL_TOO_LONG_MESSAGE = `The email must be ${EMAIL_MAX_LENGTH} characters or fewer.`
const DEFAULT_ROLE = 'employee'
const ROLE_KEY_PREFIX = 'roles.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function listKnownRoles(selectedRoles) {
  if (!Array.isArray(selectedRoles)) return []
  return EMPLOYEE_ROLE_OPTIONS.map((roleOption) => roleOption.value).filter((roleValue) => selectedRoles.includes(roleValue))
}

export function createEmployeeLoginForm(employee) {
  return { email: employee?.personal_email ?? '', roles: [DEFAULT_ROLE] }
}

export function findEmployeeLoginEmailErrors(loginForm, employee) {
  const emailText = toText(loginForm?.email)
  if (emailText === '') return toText(employee?.personal_email) === '' ? { email: [EMAIL_REQUIRED_MESSAGE] } : {}
  if (emailText.length > EMAIL_MAX_LENGTH) return { email: [EMAIL_TOO_LONG_MESSAGE] }
  return EMAIL_PATTERN.test(emailText) ? {} : { email: [EMAIL_MESSAGE] }
}

export function findEmployeeLoginRoleErrors(loginForm, canGrantRoles) {
  if (canGrantRoles !== true) return {}
  return listKnownRoles(loginForm?.roles).length === 0 ? { roles: [ROLES_REQUIRED_MESSAGE] } : {}
}

export function buildEmployeeLoginPayload(loginForm, canGrantRoles) {
  const loginPayload = {}
  const emailText = toText(loginForm?.email)
  if (emailText !== '') loginPayload.email = emailText
  if (canGrantRoles === true) loginPayload.roles = listKnownRoles(loginForm?.roles)
  return loginPayload
}

export function mapEmployeeLoginErrors(validationErrors) {
  const mappedErrors = {}
  if (validationErrors === null || typeof validationErrors !== 'object') return mappedErrors
  for (const [errorKey, messages] of Object.entries(validationErrors)) {
    const fieldKey = errorKey.startsWith(ROLE_KEY_PREFIX) ? 'roles' : errorKey
    mappedErrors[fieldKey] = [...(mappedErrors[fieldKey] ?? []), ...messages]
  }
  return mappedErrors
}
