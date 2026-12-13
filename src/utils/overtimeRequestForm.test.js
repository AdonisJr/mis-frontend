import { describe, it, expect } from 'vitest'
import {
  buildOvertimePayload,
  createEmptyOvertimeForm,
  findOvertimeFormErrors,
} from '@/utils/overtimeRequestForm.js'

function buildForm(overrides) {
  return { employee_id: '12', date: '2030-09-10', hours: '1.5', reason: 'Closing the books', ...overrides }
}

describe('overtimeRequestForm', () => {
  it('starts on today with no hours', () => {
    expect(createEmptyOvertimeForm('2030-09-10')).toEqual({ employee_id: '', date: '2030-09-10', hours: '', reason: '' })
  })

  it('refuses hours that are zero, negative, above 24, too precise or not a number', () => {
    for (const badHours of ['0', '-1', '24.01', '1.005', 'abc', '']) {
      expect(findOvertimeFormErrors(buildForm({ hours: badHours })).hours).toBeDefined()
    }
  })

  it('accepts 0.25, 24 and 24.00', () => {
    for (const goodHours of ['0.25', '24', '24.00']) {
      expect(findOvertimeFormErrors(buildForm({ hours: goodHours })).hours).toBeUndefined()
    }
  })

  it('accepts a future date but refuses an invalid one', () => {
    expect(findOvertimeFormErrors(buildForm({ date: '2031-01-01' })).date).toBeUndefined()
    expect(findOvertimeFormErrors(buildForm({ date: 'x' })).date).toBeDefined()
  })

  it('requires an employee and a reason of at most 500 characters', () => {
    expect(findOvertimeFormErrors(buildForm({ employee_id: '' })).employee_id).toBeDefined()
    expect(findOvertimeFormErrors(buildForm({ reason: '' })).reason).toBeDefined()
    expect(findOvertimeFormErrors(buildForm({ reason: 'a'.repeat(501) })).reason).toBeDefined()
    expect(findOvertimeFormErrors(buildForm())).toEqual({})
  })

  it('builds the payload with a 2-decimal hours string', () => {
    expect(buildOvertimePayload(buildForm({ reason: ' Closing ' }))).toEqual({
      employee_id: 12,
      date: '2030-09-10',
      hours: '1.50',
      reason: 'Closing',
    })
  })
})
