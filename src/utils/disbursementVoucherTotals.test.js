import { describe, it, expect } from 'vitest'
import { computeVoucherTotals, findWithholdingError } from '@/utils/disbursementVoucherTotals.js'

const TWO_LINES = [{ amount: '1000.00' }, { amount: '500.50' }]

describe('computeVoucherTotals', () => {
  it('adds the valid lines into gross and subtracts the withholding for net', () => {
    expect(computeVoucherTotals(TWO_LINES, '50.25')).toEqual({ grossCents: 150050, withholdingCents: 5025, netCents: 145025 })
  })

  it('counts a blank, malformed, zero or oversized line as 0', () => {
    const lines = [{ amount: '' }, { amount: 'abc' }, { amount: '0' }, { amount: '1000000000.00' }, { amount: ' 10 ' }]
    expect(computeVoucherTotals(lines, '').grossCents).toBe(1000)
    expect(computeVoucherTotals(null, undefined)).toEqual({ grossCents: 0, withholdingCents: 0, netCents: 0 })
  })

  it('treats a blank or malformed withholding as 0', () => {
    expect(computeVoucherTotals(TWO_LINES, '').withholdingCents).toBe(0)
    expect(computeVoucherTotals(TWO_LINES, '1e3').withholdingCents).toBe(0)
  })
})

describe('findWithholdingError', () => {
  const grossTotals = (withholdingText) => computeVoucherTotals([{ amount: '100.00' }], withholdingText)

  it('accepts blank, zero and anything below gross', () => {
    expect(findWithholdingError('', grossTotals(''))).toBe('')
    expect(findWithholdingError('0', grossTotals('0'))).toBe('')
    expect(findWithholdingError('99.99', grossTotals('99.99'))).toBe('')
  })

  it('refuses withholding equal to or above gross', () => {
    const expected = 'Withholding must be less than the gross amount of ₱100.00.'
    expect(findWithholdingError('100', grossTotals('100'))).toBe(expected)
    expect(findWithholdingError('100.01', grossTotals('100.01'))).toBe(expected)
  })

  it('refuses a malformed withholding', () => {
    const decimalsMessage = 'Enter an amount with up to 2 decimals.'
    expect(findWithholdingError('1e3', grossTotals('1e3'))).toBe(decimalsMessage)
    expect(findWithholdingError('100.005', grossTotals('100.005'))).toBe(decimalsMessage)
  })
})
