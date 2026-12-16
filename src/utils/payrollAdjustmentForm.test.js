import { describe, it, expect } from 'vitest'
import {
  buildAdjustmentPayload,
  buildAdjustmentTypeOptions,
  buildFormFromAdjustment,
  createAdjustmentForm,
  findAdjustmentFormErrors,
} from '@/utils/payrollAdjustmentForm.js'

function buildForm(overrides) {
  return { employee_id: '3', pay_item_type_id: '9', amount: '500', reason: 'Merit bonus', ...overrides }
}

describe('adjustment form', () => {
  it('starts empty or with a preset employee', () => {
    expect(createAdjustmentForm('')).toEqual({ employee_id: '', pay_item_type_id: '', amount: '', reason: '' })
    expect(createAdjustmentForm(3).employee_id).toBe('3')
  })

  it('builds from a record', () => {
    const adjustment = { employee: { id: 3 }, pay_item_type: { id: 9 }, amount: '500.00', reason: 'Merit' }
    expect(buildFormFromAdjustment(adjustment)).toEqual({ employee_id: '3', pay_item_type_id: '9', amount: '500.00', reason: 'Merit' })
  })

  it('requires employee, type, amount and reason', () => {
    expect(Object.keys(findAdjustmentFormErrors(createAdjustmentForm('')))).toEqual(['employee_id', 'pay_item_type_id', 'amount', 'reason'])
    expect(findAdjustmentFormErrors(buildForm())).toEqual({})
    expect(findAdjustmentFormErrors(buildForm({ reason: 'a'.repeat(501) })).reason).toBeDefined()
  })

  it('checks the amount edges', () => {
    expect(findAdjustmentFormErrors(buildForm({ amount: '0' })).amount).toBeDefined()
    expect(findAdjustmentFormErrors(buildForm({ amount: '0.01' }))).toEqual({})
    expect(findAdjustmentFormErrors(buildForm({ amount: '999999999.99' }))).toEqual({})
    expect(findAdjustmentFormErrors(buildForm({ amount: '1000000000.00' })).amount).toBeDefined()
    expect(findAdjustmentFormErrors(buildForm({ amount: '-5' })).amount).toBeDefined()
  })

  it('builds the payload and the type options', () => {
    expect(buildAdjustmentPayload(buildForm({ reason: ' Merit ' }))).toEqual({
      employee_id: 3,
      pay_item_type_id: 9,
      amount: '500.00',
      reason: 'Merit',
    })
    const payItemTypes = [
      { id: 9, kind: 'earning', name: 'Bonus', is_system: false },
      { id: 1, kind: 'earning', name: 'Basic pay', is_system: true },
    ]
    expect(buildAdjustmentTypeOptions(payItemTypes, null)).toEqual([{ value: '9', label: 'Earning · Bonus' }])
    const ownType = { id: 1, kind: 'earning', name: 'Basic pay' }
    expect(buildAdjustmentTypeOptions(payItemTypes, ownType).map((option) => option.value)).toEqual(['9', '1'])
    expect(buildAdjustmentTypeOptions(payItemTypes, { id: 9, kind: 'earning', name: 'Bonus' })).toHaveLength(1)
  })
})
