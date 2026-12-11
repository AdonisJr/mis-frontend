import { describe, it, expect } from 'vitest'
import {
  buildDepartmentPayload,
  buildFormFromDepartment,
  createEmptyDepartmentForm,
  findDepartmentFormErrors,
} from '@/utils/departmentForm.js'

describe('department form', () => {
  it('starts empty', () => {
    expect(createEmptyDepartmentForm()).toEqual({ name: '', code: '', head_employee_id: '' })
    expect(buildFormFromDepartment(null)).toEqual(createEmptyDepartmentForm())
  })

  it('reads the head id from the record', () => {
    const department = { name: 'Science', code: null, head: { id: 7, first_name: 'A', last_name: 'B' } }
    expect(buildFormFromDepartment(department)).toEqual({ name: 'Science', code: '', head_employee_id: '7' })
  })

  it('requires a name up to 150 characters and limits the code to 20', () => {
    expect(findDepartmentFormErrors({ name: ' ', code: '' })).toHaveProperty('name')
    expect(findDepartmentFormErrors({ name: 'x'.repeat(151), code: '' })).toHaveProperty('name')
    expect(findDepartmentFormErrors({ name: 'x'.repeat(150), code: 'c'.repeat(20) })).toEqual({})
    expect(findDepartmentFormErrors({ name: 'x', code: 'c'.repeat(21) })).toHaveProperty('code')
  })

  it('builds a trimmed payload with null blanks and a numeric head', () => {
    expect(buildDepartmentPayload({ name: ' Science ', code: ' ', head_employee_id: '7' })).toEqual({
      name: 'Science',
      code: null,
      head_employee_id: 7,
    })
    expect(buildDepartmentPayload({ name: 'A', code: 'sci', head_employee_id: '' }).head_employee_id).toBeNull()
  })
})
