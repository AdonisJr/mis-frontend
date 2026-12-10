import { describe, it, expect } from 'vitest'
import {
  buildFormFromRequirementType,
  buildRequirementTypePayload,
  createEmptyRequirementTypeForm,
  findRequirementTypeFormErrors,
  toggleGradeLevelId,
} from '@/utils/requirementTypeForm.js'

function buildValidForm() {
  return { ...createEmptyRequirementTypeForm(), name: 'Baptismal Certificate', code: 'BAPT' }
}

describe('createEmptyRequirementTypeForm', () => {
  it('starts applying to all, required, order 0, no levels', () => {
    expect(createEmptyRequirementTypeForm()).toEqual({
      name: '',
      code: '',
      description: '',
      applies_to: 'all',
      grade_level_ids: [],
      is_required: true,
      display_order: '0',
    })
  })
})

describe('buildFormFromRequirementType', () => {
  it('copies a record, turning level ids and the order into strings', () => {
    const requirementType = {
      id: 9,
      name: 'Form 137',
      code: 'F137',
      description: null,
      applies_to: 'transferee',
      grade_levels: [{ id: 7, name: 'Grade 7', stage: 'jhs' }],
      is_required: false,
      display_order: 3,
    }
    expect(buildFormFromRequirementType(requirementType)).toEqual({
      name: 'Form 137',
      code: 'F137',
      description: '',
      applies_to: 'transferee',
      grade_level_ids: ['7'],
      is_required: false,
      display_order: '3',
    })
  })

  it('returns the empty form for a null record', () => {
    expect(buildFormFromRequirementType(null)).toEqual(createEmptyRequirementTypeForm())
  })
})

describe('toggleGradeLevelId', () => {
  it('adds a missing id, removes a present one and ignores a bad id', () => {
    expect(toggleGradeLevelId(['7'], '9')).toEqual(['7', '9'])
    expect(toggleGradeLevelId(['7', '9'], 7)).toEqual(['9'])
    expect(toggleGradeLevelId(['7'], 'x')).toEqual(['7'])
  })
})

describe('findRequirementTypeFormErrors', () => {
  it('accepts a valid form', () => {
    expect(findRequirementTypeFormErrors(buildValidForm())).toEqual({})
  })

  it('requires name and code, trimming whitespace', () => {
    const formErrors = findRequirementTypeFormErrors({ ...buildValidForm(), name: '  ', code: '' })
    expect(formErrors.name).toEqual(['Name is required.'])
    expect(formErrors.code).toEqual(['Code is required.'])
  })

  it('checks the length edges 150/151, 20/21 and 1000/1001', () => {
    const edgeForm = { ...buildValidForm(), name: 'n'.repeat(150), code: 'c'.repeat(20), description: 'd'.repeat(1000) }
    expect(findRequirementTypeFormErrors(edgeForm)).toEqual({})
    const overForm = { ...buildValidForm(), name: 'n'.repeat(151), code: 'c'.repeat(21), description: 'd'.repeat(1001) }
    expect(Object.keys(findRequirementTypeFormErrors(overForm))).toEqual(['name', 'code', 'description'])
  })

  it('accepts display order 0 and 9999 and refuses -1, 10000, 1.5 and text', () => {
    for (const goodOrder of ['0', '9999']) {
      expect(findRequirementTypeFormErrors({ ...buildValidForm(), display_order: goodOrder })).toEqual({})
    }
    for (const badOrder of ['-1', '10000', '1.5', 'abc', '']) {
      const formErrors = findRequirementTypeFormErrors({ ...buildValidForm(), display_order: badOrder })
      expect(formErrors.display_order).toEqual(['Display order must be a whole number from 0 to 9999.'])
    }
  })

  it('refuses an unknown applies_to', () => {
    const formErrors = findRequirementTypeFormErrors({ ...buildValidForm(), applies_to: 'returning' })
    expect(formErrors.applies_to).toEqual(['Choose who it applies to.'])
  })
})

describe('buildRequirementTypePayload', () => {
  it('trims, upper-cases the code, nulls a blank description and sorts level ids as numbers', () => {
    const payload = buildRequirementTypePayload({
      name: '  Baptismal Certificate ',
      code: ' bapt ',
      description: '  ',
      applies_to: 'new',
      grade_level_ids: ['9', '7', '9', 'x'],
      is_required: false,
      display_order: ' 12 ',
    })
    expect(payload).toEqual({
      name: 'Baptismal Certificate',
      code: 'BAPT',
      description: null,
      applies_to: 'new',
      grade_level_ids: [7, 9],
      is_required: false,
      display_order: 12,
    })
  })

  it('never sends is_active', () => {
    expect(buildRequirementTypePayload({ ...buildValidForm(), is_active: false })).not.toHaveProperty('is_active')
  })
})
