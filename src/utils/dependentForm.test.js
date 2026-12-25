import { describe, it, expect } from 'vitest'
import {
  buildDependentPayload,
  buildFormFromDependent,
  createDependentForm,
  findDependentErrors,
} from '@/utils/dependentForm.js'

const TODAY = '2026-12-25'

function buildForm(overrides) {
  return {
    last_name: 'Reyes',
    first_name: 'Ana',
    middle_name: '',
    relationship: 'child',
    birth_date: '2020-05-01',
    sex: 'female',
    is_pwd: false,
    ...overrides,
  }
}

describe('dependentForm', () => {
  it('starts empty and round trips a stored dependent', () => {
    expect(createDependentForm()).toMatchObject({ last_name: '', relationship: '', is_pwd: false })
    const stored = { ...buildForm({ is_pwd: true }), middle_name: null }
    expect(buildDependentPayload(buildFormFromDependent(stored))).toEqual(stored)
  })

  it('refuses blank or too long names', () => {
    const errors = findDependentErrors(buildForm({ last_name: ' ', first_name: 'a'.repeat(101) }), TODAY)
    expect(Object.keys(errors)).toEqual(['last_name', 'first_name'])
    expect(findDependentErrors(buildForm({ first_name: 'a'.repeat(100) }), TODAY)).toEqual({})
  })

  it('accepts a birth date up to today only', () => {
    expect(findDependentErrors(buildForm({ birth_date: TODAY }), TODAY)).toEqual({})
    for (const birthDate of ['2026-12-26', '2026-02-30', '']) {
      expect(findDependentErrors(buildForm({ birth_date: birthDate }), TODAY).birth_date).toBeDefined()
    }
  })

  it('builds the full payload with a null blank middle name', () => {
    const payload = buildDependentPayload(buildForm({ middle_name: '  ' }))
    expect(Object.keys(payload)).toEqual(['last_name', 'first_name', 'middle_name', 'relationship', 'birth_date', 'sex', 'is_pwd'])
    expect(payload).toMatchObject({ middle_name: null, is_pwd: false })
  })
})
