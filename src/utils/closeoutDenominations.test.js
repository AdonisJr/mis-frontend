import { describe, it, expect } from 'vitest'
import {
  DENOMINATIONS,
  QUANTITY_INVALID_MESSAGE,
  buildDenominationPayload,
  buildDenominationRows,
  computeCountedCashCents,
  computeLineCents,
  createDenominationCounts,
  findDenominationErrors,
  toQuantity,
} from '@/utils/closeoutDenominations.js'

const coinQuarter = DENOMINATIONS.find((denomination) => denomination.code === 'coin_0_25')
const coinOne = DENOMINATIONS.find((denomination) => denomination.code === 'coin_1')

describe('DENOMINATIONS', () => {
  it('lists the 11 codes in order with the two peso-20 kinds', () => {
    expect(DENOMINATIONS.map((denomination) => denomination.code)).toEqual([
      'bill_1000',
      'bill_500',
      'bill_200',
      'bill_100',
      'bill_50',
      'bill_20',
      'coin_20',
      'coin_10',
      'coin_5',
      'coin_1',
      'coin_0_25',
    ])
    const twenties = DENOMINATIONS.filter((denomination) => denomination.cents === 2000)
    expect(twenties.map((denomination) => denomination.kindLabel)).toEqual(['Bill', 'Coin'])
    expect(DENOMINATIONS.every((denomination) => denomination.cents === Math.round(Number(denomination.value) * 100))).toBe(true)
  })
})

describe('createDenominationCounts', () => {
  it('reads quantities from server rows and leaves 0 or missing rows blank', () => {
    const counts = createDenominationCounts([
      { code: 'bill_1000', quantity: 3 },
      { code: 'coin_1', quantity: 0 },
    ])
    expect(counts.bill_1000).toBe('3')
    expect(counts.coin_1).toBe('')
    expect(counts.coin_0_25).toBe('')
    expect(Object.keys(counts)).toHaveLength(11)
    expect(createDenominationCounts(null).bill_500).toBe('')
  })
})

describe('toQuantity', () => {
  it('accepts whole numbers and blanks and refuses everything else', () => {
    expect(toQuantity('')).toBe(0)
    expect(toQuantity('   ')).toBe(0)
    expect(toQuantity('99999')).toBe(99999)
    expect(toQuantity('007')).toBe(7)
    for (const badValue of ['-1', '2.5', '1e3', '100000', ' 3 ', 'abc']) {
      expect(toQuantity(badValue)).toBeNull()
    }
  })
})

describe('cash cents', () => {
  it('counts 3 quarter coins and one peso coin as exactly 175 cents', () => {
    expect(computeLineCents(coinQuarter, '3')).toBe(75)
    expect(computeLineCents(coinOne, '1')).toBe(100)
    expect(computeLineCents(coinOne, '-1')).toBe(0)
    expect(computeCountedCashCents({ coin_0_25: '3', coin_1: '1' })).toBe(175)
    expect(computeCountedCashCents({ bill_1000: '3', coin_0_25: '4', bill_500: 'x' })).toBe(300100)
    expect(computeCountedCashCents(null)).toBe(0)
  })
})

describe('findDenominationErrors', () => {
  it('keys errors by denominations.<code>', () => {
    const errors = findDenominationErrors({ bill_500: '2.5', coin_5: '100000', bill_100: '4' })
    expect(Object.keys(errors).sort()).toEqual(['denominations.bill_500', 'denominations.coin_5'])
    expect(errors['denominations.bill_500']).toEqual([QUANTITY_INVALID_MESSAGE])
    expect(findDenominationErrors({})).toEqual({})
  })
})

describe('buildDenominationPayload', () => {
  it('sends all 11 codes as numbers, zero where blank', () => {
    const payload = buildDenominationPayload({ bill_1000: '3', coin_0_25: '4' })
    expect(Object.keys(payload)).toHaveLength(11)
    expect(payload.bill_1000).toBe(3)
    expect(payload.coin_0_25).toBe(4)
    expect(payload.bill_500).toBe(0)
  })
})

describe('buildDenominationRows', () => {
  it('builds print rows from the server amounts and fills missing rows with zero', () => {
    const rows = buildDenominationRows([{ code: 'bill_1000', kind: 'bill', value: '1000.00', quantity: 3, amount: '3000.00' }])
    expect(rows).toHaveLength(11)
    expect(rows[0]).toEqual({ code: 'bill_1000', label: '₱1,000', kindLabel: 'Bill', quantity: 3, amountText: '₱3,000.00' })
    expect(rows[1]).toEqual({ code: 'bill_500', label: '₱500', kindLabel: 'Bill', quantity: 0, amountText: '₱0.00' })
    expect(buildDenominationRows(undefined)).toHaveLength(11)
  })
})
