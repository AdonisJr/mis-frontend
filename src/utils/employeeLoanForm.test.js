import { describe, it, expect } from 'vitest'
import {
  buildAdjustmentPayload,
  buildFormFromLoan,
  buildLoanPayload,
  createAdjustmentForm,
  createEmptyLoanForm,
  findAdjustmentErrors,
  findLoanFormErrors,
} from '@/utils/employeeLoanForm.js'

function buildLoan(overrides) {
  return { ...createEmptyLoanForm('2027-01-01'), pay_item_type_id: '5', principal: '10000', amortization: '3000', ...overrides }
}

describe('loan form', () => {
  it('starts empty on today', () => {
    expect(createEmptyLoanForm('2027-01-01')).toEqual({ pay_item_type_id: '', principal: '', amortization: '', start_date: '2027-01-01' })
  })

  it('builds from a loan', () => {
    expect(
      buildFormFromLoan({ pay_item_type: { id: 5 }, principal: '10000.00', amortization: '3000.00', start_date: '2027-01-01' }),
    ).toEqual({ pay_item_type_id: '5', principal: '10000.00', amortization: '3000.00', start_date: '2027-01-01' })
  })

  it('checks the principal', () => {
    for (const principal of ['0', '-5', '1.234', 'abc', '']) {
      expect(findLoanFormErrors(buildLoan({ principal })).principal).toBeDefined()
    }
    expect(findLoanFormErrors(buildLoan())).toEqual({})
  })

  it('lets the amortization equal the principal but not exceed it', () => {
    expect(findLoanFormErrors(buildLoan({ principal: '5000', amortization: '5000' }))).toEqual({})
    expect(findLoanFormErrors(buildLoan({ principal: '5000', amortization: '5000.01' })).amortization).toBeDefined()
    expect(findLoanFormErrors(buildLoan({ amortization: '0' })).amortization).toBeDefined()
  })

  it('needs a type and a real start date', () => {
    expect(findLoanFormErrors(buildLoan({ pay_item_type_id: '' })).pay_item_type_id).toBeDefined()
    expect(findLoanFormErrors(buildLoan({ start_date: '2027-13-01' })).start_date).toBeDefined()
  })

  it('sends the exact keys', () => {
    expect(buildLoanPayload(buildLoan())).toEqual({
      pay_item_type_id: 5,
      principal: '10000.00',
      amortization: '3000.00',
      start_date: '2027-01-01',
    })
  })
})

describe('adjustment form', () => {
  const valid = { amount: '2500', reason: 'Cash payment' }

  it('starts empty', () => {
    expect(createAdjustmentForm()).toEqual({ amount: '', reason: '' })
  })

  it('accepts an amount equal to the balance and refuses one cent more', () => {
    expect(findAdjustmentErrors({ ...valid, amount: '10000.00' }, '10000.00')).toEqual({})
    expect(findAdjustmentErrors({ ...valid, amount: '10000.01' }, '10000.00').amount).toBeDefined()
    expect(findAdjustmentErrors({ ...valid, amount: '0' }, '10000.00').amount).toBeDefined()
  })

  it('checks the reason', () => {
    expect(findAdjustmentErrors({ ...valid, reason: '  ' }, '10000.00').reason).toBeDefined()
    expect(findAdjustmentErrors({ ...valid, reason: 'a'.repeat(500) }, '10000.00')).toEqual({})
    expect(findAdjustmentErrors({ ...valid, reason: 'a'.repeat(501) }, '10000.00').reason).toBeDefined()
  })

  it('sends the exact keys, trimmed', () => {
    expect(buildAdjustmentPayload({ amount: '2500', reason: ' Cash payment ' })).toEqual({ amount: '2500.00', reason: 'Cash payment' })
  })
})
