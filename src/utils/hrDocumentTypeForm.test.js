import { describe, it, expect } from 'vitest'
import {
  buildFormFromHrDocumentType,
  buildHrDocumentTypePayload,
  createEmptyHrDocumentTypeForm,
  findHrDocumentTypeFormErrors,
} from '@/utils/hrDocumentTypeForm.js'

describe('document type form', () => {
  it('starts empty and reads a record', () => {
    expect(createEmptyHrDocumentTypeForm()).toEqual({ name: '', description: '', is_employee_visible: false })
    expect(buildFormFromHrDocumentType({ name: 'Resume', description: null })).toEqual({
      name: 'Resume',
      description: '',
      is_employee_visible: false,
    })
  })

  it('requires a name up to 150 characters and limits the description to 1000', () => {
    expect(findHrDocumentTypeFormErrors({ name: '', description: '' })).toHaveProperty('name')
    expect(findHrDocumentTypeFormErrors({ name: 'x'.repeat(151), description: '' })).toHaveProperty('name')
    expect(findHrDocumentTypeFormErrors({ name: 'x', description: 'd'.repeat(1000) })).toEqual({})
    expect(findHrDocumentTypeFormErrors({ name: 'x', description: 'd'.repeat(1001) })).toHaveProperty('description')
  })

  it('builds a trimmed payload with a null blank description', () => {
    expect(buildHrDocumentTypePayload({ name: ' Resume ', description: ' ' })).toEqual({
      name: 'Resume',
      description: null,
      is_employee_visible: false,
    })
    expect(buildHrDocumentTypePayload({ name: 'R', description: ' cv ' }).description).toBe('cv')
  })

  it('reads and sends the employee visibility flag', () => {
    expect(buildFormFromHrDocumentType({ name: 'Payslip', description: null, is_employee_visible: true }).is_employee_visible).toBe(true)
    expect(buildHrDocumentTypePayload({ name: 'P', description: '', is_employee_visible: true }).is_employee_visible).toBe(true)
    expect(buildHrDocumentTypePayload({ name: 'P', description: '' }).is_employee_visible).toBe(false)
  })
})
