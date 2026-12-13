import { describe, it, expect } from 'vitest'
import {
  ADJUSTMENT_AMOUNT_MESSAGE,
  NEGATIVE_MESSAGE,
  NO_BALANCE_MESSAGE,
  PENDING_WARNING_MESSAGE,
  YEAR_NOT_ENDED_MESSAGE,
  ZERO_AMOUNT_MESSAGE,
  buildLeaveAdjustmentPayload,
  createLeaveAdjustmentForm,
  findCarryOverErrors,
  findLeaveAdjustmentErrors,
  findPendingWarning,
  listCarryOverYearOptions,
} from '@/utils/leaveBalanceForm.js'

const OPEN_CONTEXT = { isBalanceBased: true, availableText: null, pendingText: null }

function buildForm(overrides) {
  return { employee_id: '7', leave_type_id: '3', year: '2031', amount: '1', reason: 'Fix', ...overrides }
}

describe('leaveBalanceForm', () => {
  it('presets the form from a balance row or from nothing', () => {
    expect(createLeaveAdjustmentForm({ employeeId: 7, leaveTypeId: 3 }, '2031')).toEqual({
      employee_id: '7',
      leave_type_id: '3',
      year: '2031',
      amount: '',
      reason: '',
    })
    expect(createLeaveAdjustmentForm(null, '2031')).toMatchObject({ employee_id: '', leave_type_id: '' })
    expect(createLeaveAdjustmentForm({ employeeId: 7, leaveTypeId: null, balanceId: null }, '2031').leave_type_id).toBe('')
  })

  it('checks the amount edges', () => {
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '0' }), OPEN_CONTEXT).amount).toEqual([ZERO_AMOUNT_MESSAGE])
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '-0.00' }), OPEN_CONTEXT).amount).toEqual([ZERO_AMOUNT_MESSAGE])
    for (const badAmount of ['+1', '1.005', '366.01', '-366.01', 'abc', '']) {
      expect(findLeaveAdjustmentErrors(buildForm({ amount: badAmount }), OPEN_CONTEXT).amount).toEqual([ADJUSTMENT_AMOUNT_MESSAGE])
    }
    for (const goodAmount of ['-366', '366', '1.5', '-0.25']) {
      expect(findLeaveAdjustmentErrors(buildForm({ amount: goodAmount }), OPEN_CONTEXT)).toEqual({})
    }
  })

  it('refuses a negative result', () => {
    const balanceContext = { isBalanceBased: true, availableText: '2.00', pendingText: '0.00' }
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '-2.00' }), balanceContext)).toEqual({})
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '-2.01' }), balanceContext).amount).toEqual([NEGATIVE_MESSAGE])
  })

  it('accepts only amounts that bring a negative available to zero or more', () => {
    const negativeContext = { isBalanceBased: true, availableText: '-3.00', pendingText: '0.00' }
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '2' }), negativeContext).amount).toEqual([NEGATIVE_MESSAGE])
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '3' }), negativeContext)).toEqual({})
  })

  it('refuses a type with no balance and requires the fields', () => {
    const noBalanceErrors = findLeaveAdjustmentErrors(buildForm(), { isBalanceBased: false, availableText: null, pendingText: null })
    expect(noBalanceErrors.leave_type_id).toEqual([NO_BALANCE_MESSAGE])
    const blankErrors = findLeaveAdjustmentErrors(buildForm({ employee_id: '', leave_type_id: '', year: '', reason: ' ' }), OPEN_CONTEXT)
    expect(Object.keys(blankErrors).sort()).toEqual(['employee_id', 'leave_type_id', 'reason', 'year'])
  })

  it('builds the payload with a signed 2-decimal amount', () => {
    expect(buildLeaveAdjustmentPayload(buildForm({ amount: '-1.5', reason: ' Fix ' }))).toEqual({
      employee_id: 7,
      leave_type_id: 3,
      year: 2031,
      amount: '-1.50',
      reason: 'Fix',
    })
    expect(buildLeaveAdjustmentPayload(buildForm({ amount: '2' })).amount).toBe('2.00')
  })

  it('lists ten ended years, never below 2000, and refuses a year that has not ended', () => {
    expect(listCarryOverYearOptions(2031)).toEqual(['2030', '2029', '2028', '2027', '2026', '2025', '2024', '2023', '2022', '2021'])
    expect(listCarryOverYearOptions(2005)).toEqual(['2004', '2003', '2002', '2001', '2000'])
    expect(findCarryOverErrors('2030', 2031)).toEqual({})
    expect(findCarryOverErrors('2031', 2031).from_year).toEqual([YEAR_NOT_ENDED_MESSAGE])
    expect(findCarryOverErrors('', 2031).from_year).toHaveLength(1)
  })

  it('warns, without blocking, when pending requests would no longer fit', () => {
    const pendingContext = { isBalanceBased: true, availableText: '10.00', pendingText: '3.00' }
    expect(findPendingWarning(buildForm({ amount: '-8' }), pendingContext)).toBe(PENDING_WARNING_MESSAGE)
    expect(findPendingWarning(buildForm({ amount: '-7' }), pendingContext)).toBe('')
    expect(findLeaveAdjustmentErrors(buildForm({ amount: '-8' }), pendingContext)).toEqual({})
    expect(findPendingWarning(buildForm({ amount: '-8' }), OPEN_CONTEXT)).toBe('')
    expect(findPendingWarning(buildForm({ amount: 'x' }), pendingContext)).toBe('')
  })
})
