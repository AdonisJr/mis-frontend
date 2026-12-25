import { describe, it, expect } from 'vitest'
import {
  SHARE_TOTAL_MESSAGE,
  buildBenefitPlanPayload,
  buildCreatePlanPayload,
  buildFormFromBenefitPlan,
  createBenefitPlanForm,
  findBenefitPlanErrors,
  findRateErrors,
} from '@/utils/benefitPlanForm.js'

const RATE = {
  effective_from: '2026-12-25',
  member_premium: '1500',
  dependent_premium: '1200.00',
  employer_share_percent: '60.00',
  employee_share_percent: '40.00',
}

function buildForm(overrides) {
  return { ...createBenefitPlanForm('2026-12-25'), provider: 'Maxicare', name: 'Gold', rate: { ...RATE }, ...overrides }
}

function findRate(overrides) {
  return findRateErrors({ ...RATE, ...overrides }, 'rate.')
}

describe('benefitPlanForm', () => {
  it('starts a new plan with its defaults', () => {
    const planForm = createBenefitPlanForm('2026-12-25')
    expect(planForm).toMatchObject({ type: 'hmo', eligible_employment_types: ['regular'], min_service_months: '0' })
    expect(planForm.rate.effective_from).toBe('2026-12-25')
  })

  it('round trips a stored plan', () => {
    const plan = {
      type: 'group_life',
      provider: 'Insular',
      name: 'Life',
      coverage_period: null,
      eligible_employment_types: ['regular'],
      min_service_months: 6,
    }
    expect(buildBenefitPlanPayload(buildFormFromBenefitPlan(plan))).toEqual(plan)
  })

  it('requires the texts, their lengths and an employment type', () => {
    const blankErrors = findBenefitPlanErrors(buildForm({ provider: ' ', name: '', eligible_employment_types: [] }), false)
    expect(Object.keys(blankErrors)).toEqual(['provider', 'name', 'eligible_employment_types'])
    const longForm = buildForm({ provider: 'a'.repeat(151), name: 'a'.repeat(150), coverage_period: 'a'.repeat(101) })
    expect(Object.keys(findBenefitPlanErrors(longForm, false))).toEqual(['provider', 'coverage_period'])
  })

  it('accepts service months from 0 to 120 only', () => {
    for (const monthsText of ['121', '-1', 'abc', '12.5']) {
      expect(findBenefitPlanErrors(buildForm({ min_service_months: monthsText }), false).min_service_months).toBeDefined()
    }
    expect(findBenefitPlanErrors(buildForm({ min_service_months: '120' }), false)).toEqual({})
    expect(buildBenefitPlanPayload(buildForm({ min_service_months: '120' })).min_service_months).toBe(120)
  })

  it('bounds the premiums', () => {
    expect(findRate({ member_premium: '1.234' })['rate.member_premium']).toBeDefined()
    expect(findRate({ dependent_premium: '1000000.00' })['rate.dependent_premium']).toBeDefined()
    expect(findRate({ member_premium: '999999.99' })).toEqual({})
  })

  it('requires the shares to total 100', () => {
    expect(findRate({ employee_share_percent: '39.99' })['rate.employee_share_percent']).toEqual([SHARE_TOTAL_MESSAGE])
    expect(findRate({ employer_share_percent: '60', employee_share_percent: '40' })).toEqual({})
    expect(findRate({ employer_share_percent: '100.01' })['rate.employer_share_percent']).toBeDefined()
  })

  it('sends the rate on create only', () => {
    const planKeys = ['type', 'provider', 'name', 'coverage_period', 'eligible_employment_types', 'min_service_months']
    expect(Object.keys(buildBenefitPlanPayload(buildForm()))).toEqual(planKeys)
    const createPayload = buildCreatePlanPayload(buildForm())
    expect(Object.keys(createPayload)).toEqual([...planKeys, 'rate'])
    expect(createPayload.rate).toEqual({ ...RATE, member_premium: '1500.00' })
  })
})
