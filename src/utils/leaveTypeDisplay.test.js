import { describe, it, expect } from 'vitest'
import {
  ACCRUAL_METHOD_OPTIONS,
  LEAVE_TYPE_COLUMNS,
  buildBalanceTypeOptions,
  buildLeaveTypeDeleteMessage,
  buildLeaveTypeOptions,
  buildLeaveTypeRows,
  formatAccrual,
  formatCarryOver,
  formatEligibility,
  formatPerRequestLimit,
} from '@/utils/leaveTypeDisplay.js'

function buildType(overrides) {
  return {
    id: 1,
    code: 'SIL',
    name: 'Service incentive leave',
    is_paid: true,
    is_half_day_allowed: true,
    requires_confirmation: false,
    eligible_sex: null,
    eligible_employment_types: null,
    min_service_months: 0,
    accrual_method: 'yearly',
    accrual_days: '5.00',
    accrual_cap_days: null,
    is_carry_over_allowed: false,
    carry_over_max_days: null,
    carry_over_expiry_months: null,
    max_days_per_request: null,
    is_active: true,
    is_statutory: false,
    is_used: false,
    ...overrides,
  }
}

describe('leaveTypeDisplay', () => {
  it('mirrors the accrual methods and lists the columns', () => {
    expect(ACCRUAL_METHOD_OPTIONS.map((option) => option.value)).toEqual(['none', 'yearly', 'monthly'])
    expect(LEAVE_TYPE_COLUMNS.map((column) => column.key)).toEqual([
      'code', 'name', 'paid', 'eligibility', 'accrual', 'carry_over', 'status',
    ])
  })

  it('describes eligibility', () => {
    expect(formatEligibility(buildType())).toBe('Everyone')
    expect(
      formatEligibility(
        buildType({
          eligible_sex: 'female',
          eligible_employment_types: ['regular', 'probationary'],
          min_service_months: 12,
          requires_confirmation: true,
        }),
      ),
    ).toBe('Female only · Regular, Probationary · 12+ months of service · HR confirms')
    expect(formatEligibility(buildType({ eligible_sex: 'male' }))).toBe('Male only')
  })

  it('describes accrual and carry-over', () => {
    expect(formatAccrual(buildType())).toBe('5 days yearly')
    expect(formatAccrual(buildType({ accrual_method: 'monthly', accrual_days: '1.25', accrual_cap_days: '15.00' }))).toBe(
      '1.25 days monthly, cap 15 days',
    )
    expect(formatAccrual(buildType({ accrual_method: 'none', accrual_days: null }))).toBe('No accrual')
    expect(formatCarryOver(buildType())).toBe('No carry-over')
    expect(formatCarryOver(buildType({ is_carry_over_allowed: true }))).toBe('All unused days')
    expect(
      formatCarryOver(buildType({ is_carry_over_allowed: true, carry_over_max_days: '5.00', carry_over_expiry_months: 3 })),
    ).toBe('Up to 5 days, expires after 3 months')
  })

  it('builds rows with chips', () => {
    const [typeRow, perRequestRow] = buildLeaveTypeRows([
      buildType({ is_statutory: true }),
      buildType({ id: 2, code: 'ML', is_paid: true, accrual_method: 'none', max_days_per_request: '105.00', is_active: false }),
    ])
    expect(typeRow.paidChip.label).toBe('Paid')
    expect(typeRow.activeChip.label).toBe('Active')
    expect(typeRow.statutoryChip.label).toBe('Statutory')
    expect(typeRow.accrual).toBe('5 days yearly')
    expect(perRequestRow.statutoryChip).toBeNull()
    expect(perRequestRow.activeChip.label).toBe('Inactive')
    expect(perRequestRow.accrual).toBe('Up to 105 days per request')
    expect(buildLeaveTypeRows(null)).toEqual([])
  })

  it('builds active-only options with flags, and the balance-based subset', () => {
    const leaveTypes = [
      buildType({ requires_confirmation: true }),
      buildType({ id: 2, code: 'ML', max_days_per_request: '105.00', accrual_method: 'none' }),
      buildType({ id: 3, code: 'LWOP', is_paid: false, accrual_method: 'none' }),
      buildType({ id: 4, code: 'OLD', is_active: false }),
    ]
    const typeOptions = buildLeaveTypeOptions(leaveTypes)
    expect(typeOptions.map((option) => option.value)).toEqual(['1', '2', '3'])
    expect(typeOptions[0]).toEqual({
      value: '1',
      label: 'SIL · Service incentive leave',
      isHalfDayAllowed: true,
      isPaid: true,
      requiresConfirmation: true,
      maxDaysPerRequest: null,
    })
    expect(typeOptions[1].maxDaysPerRequest).toBe('105.00')
    expect(buildBalanceTypeOptions(leaveTypes).map((option) => option.value)).toEqual(['1'])
    expect(buildLeaveTypeDeleteMessage(buildType())).toBe('Delete the leave type Service incentive leave? This cannot be undone.')
  })

  it('writes the per-request limit text', () => {
    expect(formatPerRequestLimit(buildType({ max_days_per_request: '105.00' }))).toBe('Up to 105 days per request')
    expect(formatPerRequestLimit(buildType())).toBe('')
  })
})
