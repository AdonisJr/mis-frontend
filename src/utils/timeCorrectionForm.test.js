import { describe, it, expect } from 'vitest'
import {
  buildCorrectionPayload,
  createEmptyCorrectionForm,
  findCorrectionFormErrors,
} from '@/utils/timeCorrectionForm.js'

const TODAY = '2030-09-10'

function buildForm(overrides) {
  return { employee_id: '12', date: TODAY, time_in: '07:30', time_out: '', reason: 'Forgot to tap', ...overrides }
}

describe('timeCorrectionForm', () => {
  it('starts on today with empty times', () => {
    expect(createEmptyCorrectionForm(TODAY)).toEqual({ employee_id: '', date: TODAY, time_in: '', time_out: '', reason: '' })
  })

  it('requires an employee', () => {
    expect(findCorrectionFormErrors(buildForm({ employee_id: '' }), TODAY).employee_id).toBeDefined()
    expect(findCorrectionFormErrors(buildForm(), TODAY)).toEqual({})
  })

  it('accepts today, refuses tomorrow and an invalid date', () => {
    expect(findCorrectionFormErrors(buildForm({ date: TODAY }), TODAY).date).toBeUndefined()
    expect(findCorrectionFormErrors(buildForm({ date: '2030-09-11' }), TODAY).date).toBeDefined()
    expect(findCorrectionFormErrors(buildForm({ date: '2030-02-30' }), TODAY).date).toBeDefined()
  })

  it('needs at least one time', () => {
    expect(findCorrectionFormErrors(buildForm({ time_in: '', time_out: '' }), TODAY).time_in).toEqual([
      'Enter a time in or a time out.',
    ])
  })

  it('refuses a time that is not HH:MM', () => {
    expect(findCorrectionFormErrors(buildForm({ time_in: '7:30' }), TODAY).time_in).toBeDefined()
  })

  it('refuses out at or before in and accepts one minute later, in-only and out-only', () => {
    const equal = findCorrectionFormErrors(buildForm({ time_out: '07:30' }), TODAY)
    expect(equal.time_out).toEqual(['The time out must be after the time in.'])
    expect(findCorrectionFormErrors(buildForm({ time_out: '07:00' }), TODAY).time_out).toBeDefined()
    expect(findCorrectionFormErrors(buildForm({ time_out: '07:31' }), TODAY)).toEqual({})
    expect(findCorrectionFormErrors(buildForm({ time_in: '', time_out: '16:30' }), TODAY)).toEqual({})
  })

  it('limits the reason to 500 characters and builds the exact payload', () => {
    expect(findCorrectionFormErrors(buildForm({ reason: ' ' }), TODAY).reason).toBeDefined()
    expect(findCorrectionFormErrors(buildForm({ reason: 'a'.repeat(500) }), TODAY).reason).toBeUndefined()
    expect(findCorrectionFormErrors(buildForm({ reason: 'a'.repeat(501) }), TODAY).reason).toBeDefined()
    expect(buildCorrectionPayload(buildForm({ reason: ' Forgot ' }))).toEqual({
      employee_id: 12,
      date: TODAY,
      time_in: '07:30',
      time_out: null,
      reason: 'Forgot',
    })
  })
})
