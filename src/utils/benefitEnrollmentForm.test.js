import { describe, it, expect } from 'vitest'
import {
  buildEnrollmentPayload,
  createEndForm,
  createEnrollmentForm,
  findEndErrors,
  findEnrollmentErrors,
  toggleDependentId,
} from '@/utils/benefitEnrollmentForm.js'

const TODAY = '2026-12-25'

function buildForm(overrides) {
  return { ...createEnrollmentForm(TODAY), benefit_plan_id: '7', ...overrides }
}

describe('benefitEnrollmentForm', () => {
  it('starts with today and no plan or dependents', () => {
    expect(createEnrollmentForm(TODAY)).toEqual({ benefit_plan_id: '', effective_date: TODAY, member_no: '', dependent_ids: [] })
    expect(createEndForm(TODAY)).toEqual({ end_date: TODAY })
  })

  it('requires a plan and sends its id as a number', () => {
    for (const planId of ['', 'abc']) {
      expect(findEnrollmentErrors(buildForm({ benefit_plan_id: planId })).benefit_plan_id).toBeDefined()
    }
    expect(buildEnrollmentPayload(buildForm()).benefit_plan_id).toBe(7)
  })

  it('limits the member number and sends a blank one as null', () => {
    expect(findEnrollmentErrors(buildForm({ member_no: 'a'.repeat(51) })).member_no).toBeDefined()
    expect(findEnrollmentErrors(buildForm({ member_no: 'a'.repeat(50) }))).toEqual({})
    expect(buildEnrollmentPayload(buildForm({ member_no: ' ' })).member_no).toBeNull()
  })

  it('toggles dependents and stops at 20', () => {
    const added = toggleDependentId(buildForm(), 3)
    expect(added.dependent_ids).toEqual([3])
    expect(toggleDependentId(added, 3).dependent_ids).toEqual([])
    const fullForm = buildForm({ dependent_ids: Array.from({ length: 20 }, (unused, index) => index + 1) })
    expect(toggleDependentId(fullForm, 21).dependent_ids).toHaveLength(20)
  })

  it('refuses an end date before the effective date only', () => {
    const enrollment = { effective_date: '2026-12-10' }
    expect(findEndErrors({ end_date: '2026-12-09' }, enrollment).end_date).toBeDefined()
    expect(findEndErrors({ end_date: '2026-12-10' }, enrollment)).toEqual({})
    expect(findEndErrors({ end_date: '2027-03-31' }, enrollment)).toEqual({})
  })
})
