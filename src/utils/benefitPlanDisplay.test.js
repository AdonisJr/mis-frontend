import { describe, it, expect } from 'vitest'
import {
  buildPlanRows,
  buildRateRows,
  filterPlanRows,
  formatEligibilityText,
  getPlanStateChip,
  getPlanTypeLabel,
} from '@/utils/benefitPlanDisplay.js'

function buildPlan(overrides) {
  return {
    id: 4,
    type: 'hmo',
    provider: 'Maxicare',
    name: 'Gold',
    eligible_employment_types: ['regular', 'probationary'],
    min_service_months: 6,
    is_active: true,
    current_rate: null,
    active_enrollment_count: 1,
    ...overrides,
  }
}

describe('benefitPlanDisplay', () => {
  it('labels plan types and keeps an unknown one raw', () => {
    expect(getPlanTypeLabel('group_life')).toBe('Group life')
    expect(getPlanTypeLabel('dental')).toBe('dental')
  })

  it('chips the plan state', () => {
    expect(getPlanStateChip({ is_active: true }).label).toBe('Active')
    expect(getPlanStateChip({ is_active: false }).label).toBe('Inactive')
  })

  it('describes eligibility with and without a service minimum', () => {
    expect(formatEligibilityText(buildPlan())).toBe('Regular, Probationary · 6 months of service')
    expect(formatEligibilityText(buildPlan({ min_service_months: 0 }))).toBe('Regular, Probationary · No minimum service')
  })

  it('builds rows with a detail link and marks a plan used by its active enrollees', () => {
    const [usedRow, unusedRow] = buildPlanRows([buildPlan(), buildPlan({ id: 5, active_enrollment_count: 0 })])
    expect(usedRow.to).toEqual({ name: 'BenefitPlanDetail', params: { planId: '4' } })
    expect(usedRow.actionRecord).toEqual({ is_active: true, is_used: true })
    expect(unusedRow.actionRecord.is_used).toBe(false)
    expect(usedRow.rate).toBe('No rate in force')
  })

  it('filters by provider or name ignoring case, and by status', () => {
    const planRows = buildPlanRows([buildPlan(), buildPlan({ id: 5, provider: 'Insular', name: 'Life', is_active: false })])
    expect(filterPlanRows(planRows, { search: ' maxi ', status: '' }).map((row) => row.id)).toEqual([4])
    expect(filterPlanRows(planRows, { search: 'LIFE', status: '' }).map((row) => row.id)).toEqual([5])
    expect(filterPlanRows(planRows, { search: '', status: 'inactive' }).map((row) => row.id)).toEqual([5])
  })

  it('marks only the current rate as in force', () => {
    const rate = { effective_from: '2026-01-01', member_premium: '1.00', dependent_premium: '1.00' }
    const rateRows = buildRateRows({ current_rate: { id: 2 }, rates: [{ ...rate, id: 3 }, { ...rate, id: 2 }] })
    expect(rateRows.map((row) => row.state?.label ?? null)).toEqual([null, 'In force'])
  })
})
