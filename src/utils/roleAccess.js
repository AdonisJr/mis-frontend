import { DASHBOARD_ROUTE_NAME } from '@/routeNames.js'

export const ADMIN_ROLE = 'admin'
export const REGISTRAR_ROLE = 'registrar'
export const CASHIER_ROLE = 'cashier'
export const ACCOUNTANT_ROLE = 'accountant'
export const HR_ROLE = 'hr'
export const EMPLOYEE_ROLE = 'employee'
export const TEACHER_ROLE = 'teacher'
export const STAFF_ROLES = [ADMIN_ROLE, REGISTRAR_ROLE, CASHIER_ROLE]
export const EMPLOYEE_ROLES = [...STAFF_ROLES, ACCOUNTANT_ROLE, HR_ROLE, EMPLOYEE_ROLE, TEACHER_ROLE]

export function findLandingRouteName(userRoles) {
  if (!hasAnyAllowedRole(userRoles, EMPLOYEE_ROLES)) return null
  return DASHBOARD_ROUTE_NAME
}

export function hasAnyAllowedRole(userRoles, allowedRoles) {
  if (!Array.isArray(userRoles)) return false
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) return false
  return userRoles.some((role) => allowedRoles.includes(role))
}
