import { describe, it, expect } from 'vitest'
import {
  ACCRUAL_METHOD_MESSAGE,
  DAYS_MESSAGE,
  EXPIRY_MONTHS_MESSAGE,
  PER_REQUEST_RULES_MESSAGE,
  SERVICE_MONTHS_MESSAGE,
  UNPAID_RULES_MESSAGE,
  USED_KIND_MESSAGE,
  buildFormFromLeaveType,
  buildLeaveTypePayload,
  createEmptyLeaveTypeForm,
  findLeaveTypeFormErrors,
} from '@/utils/leaveTypeForm.js'

function buildForm(overrides) {
  return { ...createEmptyLeaveTypeForm(), code: 'SIL', name: 'Service incentive leave', ...overrides }
}

describe('leaveTypeForm', () => {
  it('starts empty and valid once named', () => {
    expect(createEmptyLeaveTypeForm()).toMatchObject({ is_paid: true, accrual_method: 'none', min_service_months: '0' })
    expect(findLeaveTypeFormErrors(buildForm(), null)).toEqual({})
  })

  it('builds the form from a type with strings and empty values', () => {
    const typeForm = buildFormFromLeaveType({
      code: 'ML',
      name: 'Maternity',
      is_paid: true,
      eligible_sex: 'female',
      eligible_employment_types: ['regular'],
      min_service_months: 0,
      accrual_method: 'none',
      accrual_days: null,
      is_carry_over_allowed: false,
      carry_over_expiry_months: 3,
      max_days_per_request: '105.00',
    })
    expect(typeForm).toMatchObject({
      eligible_sex: 'female',
      eligible_employment_types: ['regular'],
      min_service_months: '0',
      accrual_days: '',
      carry_over_expiry_months: '3',
      max_days_per_request: '105.00',
    })
    expect(buildFormFromLeaveType(null)).toEqual(createEmptyLeaveTypeForm())
  })

  it('checks the code', () => {
    expect(findLeaveTypeFormErrors(buildForm({ code: ' ' }), null).code).toEqual(['Code is required.'])
    expect(findLeaveTypeFormErrors(buildForm({ code: 'A'.repeat(20) }), null).code).toBeUndefined()
    expect(findLeaveTypeFormErrors(buildForm({ code: 'A'.repeat(21) }), null).code).toHaveLength(1)
    expect(findLeaveTypeFormErrors(buildForm({ code: 'sil' }), null).code).toBeUndefined()
    expect(findLeaveTypeFormErrors(buildForm({ code: 'S-1' }), null).code).toEqual(['Use letters, digits and underscores only.'])
    expect(buildLeaveTypePayload(buildForm({ code: ' sil ' })).code).toBe('SIL')
  })

  it('checks the name length', () => {
    expect(findLeaveTypeFormErrors(buildForm({ name: 'N'.repeat(100) }), null).name).toBeUndefined()
    expect(findLeaveTypeFormErrors(buildForm({ name: 'N'.repeat(101) }), null).name).toHaveLength(1)
    expect(findLeaveTypeFormErrors(buildForm({ name: '' }), null).name).toHaveLength(1)
  })

  it('checks the minimum service months', () => {
    expect(findLeaveTypeFormErrors(buildForm({ min_service_months: '0' }), null)).toEqual({})
    expect(findLeaveTypeFormErrors(buildForm({ min_service_months: '600' }), null)).toEqual({})
    for (const badMonths of ['601', '-1', '1.5', '']) {
      expect(findLeaveTypeFormErrors(buildForm({ min_service_months: badMonths }), null).min_service_months).toEqual([SERVICE_MONTHS_MESSAGE])
    }
  })

  it('requires accrual days unless none, within 0.01 to 366 with 2 decimals', () => {
    expect(findLeaveTypeFormErrors(buildForm({ accrual_method: 'yearly', accrual_days: '' }), null).accrual_days).toEqual([DAYS_MESSAGE])
    for (const goodDays of ['0.01', '366', '5']) {
      expect(findLeaveTypeFormErrors(buildForm({ accrual_method: 'yearly', accrual_days: goodDays }), null)).toEqual({})
    }
    for (const badDays of ['0', '366.01', '1.005', 'x']) {
      expect(findLeaveTypeFormErrors(buildForm({ accrual_method: 'monthly', accrual_days: badDays }), null).accrual_days).toEqual([DAYS_MESSAGE])
    }
    expect(findLeaveTypeFormErrors(buildForm({ accrual_method: 'daily' }), null).accrual_method).toEqual([ACCRUAL_METHOD_MESSAGE])
  })

  it('treats the accrual cap as optional with the same limits', () => {
    const yearlyForm = { accrual_method: 'yearly', accrual_days: '5' }
    expect(findLeaveTypeFormErrors(buildForm({ ...yearlyForm, accrual_cap_days: '' }), null)).toEqual({})
    expect(findLeaveTypeFormErrors(buildForm({ ...yearlyForm, accrual_cap_days: '366' }), null)).toEqual({})
    expect(findLeaveTypeFormErrors(buildForm({ ...yearlyForm, accrual_cap_days: '0' }), null).accrual_cap_days).toEqual([DAYS_MESSAGE])
    expect(findLeaveTypeFormErrors(buildForm({ ...yearlyForm, accrual_cap_days: '366.01' }), null).accrual_cap_days).toEqual([DAYS_MESSAGE])
  })

  it('checks carry-over limits only while it is on', () => {
    const carryForm = { is_carry_over_allowed: true }
    expect(findLeaveTypeFormErrors(buildForm({ ...carryForm }), null)).toEqual({})
    expect(findLeaveTypeFormErrors(buildForm({ ...carryForm, carry_over_max_days: '0' }), null).carry_over_max_days).toEqual([DAYS_MESSAGE])
    expect(findLeaveTypeFormErrors(buildForm({ ...carryForm, carry_over_max_days: '5.50' }), null)).toEqual({})
    for (const goodMonths of ['1', '12']) {
      expect(findLeaveTypeFormErrors(buildForm({ ...carryForm, carry_over_expiry_months: goodMonths }), null)).toEqual({})
    }
    for (const badMonths of ['0', '13', '1.5']) {
      expect(findLeaveTypeFormErrors(buildForm({ ...carryForm, carry_over_expiry_months: badMonths }), null).carry_over_expiry_months).toEqual([EXPIRY_MONTHS_MESSAGE])
    }
    expect(findLeaveTypeFormErrors(buildForm({ carry_over_expiry_months: '99' }), null)).toEqual({})
  })

  it('refuses an unpaid type that accrues or carries over', () => {
    const unpaidErrors = findLeaveTypeFormErrors(
      buildForm({ is_paid: false, accrual_method: 'yearly', accrual_days: '5', is_carry_over_allowed: true }),
      null,
    )
    expect(unpaidErrors.accrual_method).toEqual([UNPAID_RULES_MESSAGE])
    expect(unpaidErrors.is_carry_over_allowed).toEqual([UNPAID_RULES_MESSAGE])
    expect(findLeaveTypeFormErrors(buildForm({ is_paid: false }), null)).toEqual({})
  })

  it('checks the per-request limit and its conflict with accrual and carry-over', () => {
    for (const goodLimit of ['0.01', '366', '105']) {
      expect(findLeaveTypeFormErrors(buildForm({ max_days_per_request: goodLimit }), null)).toEqual({})
    }
    for (const badLimit of ['0', '366.01', '1.005']) {
      expect(findLeaveTypeFormErrors(buildForm({ max_days_per_request: badLimit }), null).max_days_per_request).toEqual([DAYS_MESSAGE])
    }
    const limitedErrors = findLeaveTypeFormErrors(
      buildForm({ max_days_per_request: '105', accrual_method: 'yearly', accrual_days: '5', is_carry_over_allowed: true }),
      null,
    )
    expect(limitedErrors.accrual_method).toEqual([PER_REQUEST_RULES_MESSAGE])
    expect(limitedErrors.is_carry_over_allowed).toEqual([PER_REQUEST_RULES_MESSAGE])
    const unpaidLimitedErrors = findLeaveTypeFormErrors(
      buildForm({ is_paid: false, max_days_per_request: '105', accrual_method: 'yearly', accrual_days: '5' }),
      null,
    )
    expect(unpaidLimitedErrors.accrual_method).toEqual([UNPAID_RULES_MESSAGE])
  })

  it('locks the paid setting and the limit on a used type', () => {
    const usedType = { is_used: true, is_paid: true, max_days_per_request: '105.00' }
    const sameForm = buildForm({ max_days_per_request: '105.00' })
    expect(findLeaveTypeFormErrors(sameForm, usedType)).toEqual({})
    expect(findLeaveTypeFormErrors({ ...sameForm, max_days_per_request: '90' }, usedType)).toEqual({})
    expect(findLeaveTypeFormErrors({ ...sameForm, max_days_per_request: '' }, usedType).max_days_per_request).toEqual([USED_KIND_MESSAGE])
    expect(findLeaveTypeFormErrors({ ...sameForm, is_paid: false }, usedType).max_days_per_request).toEqual([USED_KIND_MESSAGE])
    const unlimitedType = { is_used: true, is_paid: true, max_days_per_request: null }
    expect(findLeaveTypeFormErrors(buildForm({ max_days_per_request: '10' }), unlimitedType).max_days_per_request).toEqual([USED_KIND_MESSAGE])
    expect(findLeaveTypeFormErrors(buildForm({ max_days_per_request: '' }), { ...unlimitedType, is_used: false })).toEqual({})
  })

  it('carries the cash-convertible flag as a boolean', () => {
    expect(createEmptyLeaveTypeForm().is_cash_convertible).toBe(false)
    expect(buildFormFromLeaveType({ code: 'SIL', is_cash_convertible: true }).is_cash_convertible).toBe(true)
    expect(buildFormFromLeaveType({ code: 'SIL' }).is_cash_convertible).toBe(false)
    expect(buildLeaveTypePayload(buildForm({ is_cash_convertible: true })).is_cash_convertible).toBe(true)
  })

  it('builds the exact payload with nulls', () => {
    expect(buildLeaveTypePayload(buildForm())).toEqual({
      code: 'SIL',
      name: 'Service incentive leave',
      is_paid: true,
      is_half_day_allowed: false,
      requires_confirmation: false,
      is_cash_convertible: false,
      eligible_sex: null,
      eligible_employment_types: null,
      min_service_months: 0,
      accrual_method: 'none',
      accrual_days: null,
      accrual_cap_days: null,
      is_carry_over_allowed: false,
      carry_over_max_days: null,
      carry_over_expiry_months: null,
      max_days_per_request: null,
    })
    const filledPayload = buildLeaveTypePayload(
      buildForm({
        eligible_sex: 'female',
        eligible_employment_types: ['probationary', 'regular'],
        min_service_months: '12',
        accrual_method: 'monthly',
        accrual_days: '1.25',
        accrual_cap_days: '15.00',
        is_carry_over_allowed: true,
        carry_over_max_days: '5.00',
        carry_over_expiry_months: '3',
        max_days_per_request: ' 105.00 ',
      }),
    )
    expect(filledPayload).toMatchObject({
      eligible_sex: 'female',
      eligible_employment_types: ['regular', 'probationary'],
      min_service_months: 12,
      accrual_days: '1.25',
      accrual_cap_days: '15.00',
      carry_over_max_days: '5.00',
      carry_over_expiry_months: 3,
      max_days_per_request: '105.00',
    })
    expect(filledPayload).not.toHaveProperty('accrual_starts_on')
    expect(filledPayload).not.toHaveProperty('accrued_through')
  })

  it('sends null accrual and carry-over values when those rules are off', () => {
    const offPayload = buildLeaveTypePayload(
      buildForm({ accrual_method: 'none', accrual_days: '5', accrual_cap_days: '9', carry_over_max_days: '4', carry_over_expiry_months: '2' }),
    )
    expect(offPayload).toMatchObject({ accrual_days: null, accrual_cap_days: null, carry_over_max_days: null, carry_over_expiry_months: null })
  })
})
