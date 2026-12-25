import { describe, it, expect } from 'vitest'
import {
  JOB_OPENING_FIELD_KEYS,
  buildFormFromJobOpening,
  buildJobOpeningPayload,
  createJobOpeningForm,
  findJobOpeningErrors,
} from '@/utils/jobOpeningForm.js'

function buildValidForm(patch = {}) {
  return { ...createJobOpeningForm(), position_id: '3', employment_type: 'regular', ...patch }
}

describe('jobOpeningForm', () => {
  it('starts with one slot and demo teaching off', () => {
    expect(createJobOpeningForm()).toMatchObject({ slots: '1', requires_demo_teaching: false, position_id: '' })
  })

  it('fills the form from an opening, with a null position as blank', () => {
    const openingForm = buildFormFromJobOpening({
      position: { id: 3 },
      department: null,
      slots: 4,
      employment_type: 'regular',
      description: null,
      qualifications: 'LET',
      requires_demo_teaching: true,
    })
    expect(openingForm).toEqual({
      position_id: '3',
      department_id: '',
      slots: '4',
      employment_type: 'regular',
      description: '',
      qualifications: 'LET',
      requires_demo_teaching: true,
    })
    expect(buildFormFromJobOpening(null).position_id).toBe('')
  })

  it('accepts 1 and 999 slots and refuses 0, 1000 and 2.5', () => {
    expect(findJobOpeningErrors(buildValidForm({ slots: '1' }))).toEqual({})
    expect(findJobOpeningErrors(buildValidForm({ slots: '999' }))).toEqual({})
    for (const badSlots of ['0', '1000', '2.5']) {
      expect(findJobOpeningErrors(buildValidForm({ slots: badSlots })).slots).toEqual([
        'Enter a whole number of slots from 1 to 999.',
      ])
    }
  })

  it('requires a position and a known employment type', () => {
    const openingErrors = findJobOpeningErrors(createJobOpeningForm())
    expect(openingErrors.position_id).toEqual(['Choose a value.'])
    expect(openingErrors.employment_type).toEqual(['Choose a value.'])
  })

  it('refuses a description or qualifications above 5000 characters', () => {
    const longText = 'a'.repeat(5001)
    const openingErrors = findJobOpeningErrors(buildValidForm({ description: longText, qualifications: longText }))
    expect(Object.keys(openingErrors).sort()).toEqual(['description', 'qualifications'])
  })

  it('builds a payload with exactly the seven keys', () => {
    const openingPayload = buildJobOpeningPayload(buildValidForm({ slots: '2', description: '  ', requires_demo_teaching: true }))
    expect(Object.keys(openingPayload).sort()).toEqual([...JOB_OPENING_FIELD_KEYS].sort())
    expect(openingPayload).toEqual({
      position_id: 3,
      department_id: null,
      slots: 2,
      employment_type: 'regular',
      description: null,
      qualifications: null,
      requires_demo_teaching: true,
    })
  })
})
