import { describe, it, expect } from 'vitest'
import { buildOwnLeavePayload, buildSelfEmployeeOptions, omitEmployeeId } from '@/utils/selfServiceForm.js'

describe('selfServiceForm', () => {
  it('drops employee_id, keeps the rest and does not mutate', () => {
    const requestPayload = { employee_id: 3, date: '2027-01-04', hours: '2.00' }
    expect(omitEmployeeId(requestPayload)).toEqual({ date: '2027-01-04', hours: '2.00' })
    expect(requestPayload.employee_id).toBe(3)
  })

  it('drops employee_id and is_confirmed from a leave payload', () => {
    const requestPayload = { employee_id: 3, leave_type_id: 1, is_confirmed: true, reason: 'Trip' }
    expect(buildOwnLeavePayload(requestPayload)).toEqual({ leave_type_id: 1, reason: 'Trip' })
    expect(requestPayload).toEqual({ employee_id: 3, leave_type_id: 1, is_confirmed: true, reason: 'Trip' })
  })

  it('builds one option from the profile and none without one', () => {
    const profileOptions = buildSelfEmployeeOptions({ id: 7, employee_no: 'E-007', last_name: 'Cruz', first_name: 'Ana' })
    expect(profileOptions).toHaveLength(1)
    expect(profileOptions[0].value).toBe('7')
    expect(profileOptions[0].label).toContain('E-007')
    expect(buildSelfEmployeeOptions(null)).toEqual([])
  })
})
