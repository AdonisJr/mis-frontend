import { buildEmployeeOptionLabel } from '@/utils/hrEmployeeDisplay.js'

export function omitEmployeeId(requestPayload) {
  const { employee_id: _employeeId, ...ownPayload } = requestPayload
  return ownPayload
}

// be forces is_confirmed to false on /me, so an employee can never confirm an HR-only leave type for themselves
export function buildOwnLeavePayload(requestPayload) {
  const { is_confirmed: _isConfirmed, ...ownPayload } = omitEmployeeId(requestPayload)
  return ownPayload
}

export function buildSelfEmployeeOptions(profile) {
  if (profile === null || typeof profile !== 'object') return []
  return [{ value: String(profile.id), label: buildEmployeeOptionLabel(profile) }]
}
