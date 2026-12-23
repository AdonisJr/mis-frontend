import { describe, it, expect } from 'vitest'
import {
  AMOUNT_BASIS_OPTIONS,
  USED_IN_PAYROLL_CHIP,
  CUT_OFF_OPTIONS,
  buildLockedItemNote,
  buildRecurringItemDeleteMessage,
  formatRecurringDates,
  getAmountBasisLabel,
  getCutOffLabel,
  getRecurringItemChip,
  listCutOffOptions,
} from '@/utils/recurringItemDisplay.js'

describe('mirrors and labels', () => {
  it('lists the bases and cut-offs and maps unknown values to a dash', () => {
    expect(AMOUNT_BASIS_OPTIONS.map((option) => option.value)).toEqual(['per_period', 'per_month'])
    expect(CUT_OFF_OPTIONS.map((option) => option.value)).toEqual(['every', 'first', 'second'])
    expect(getAmountBasisLabel('per_period')).toBe('Per pay period')
    expect(getCutOffLabel('second')).toBe('Second cut-off only')
    expect(getAmountBasisLabel('x')).toBe('—')
    expect(getCutOffLabel(null)).toBe('—')
  })
})

describe('listCutOffOptions', () => {
  it('offers first and second only for semi-monthly', () => {
    expect(listCutOffOptions('semi_monthly')).toHaveLength(3)
    expect(listCutOffOptions('monthly').map((option) => option.value)).toEqual(['every'])
    expect(listCutOffOptions('weekly').map((option) => option.value)).toEqual(['every'])
    expect(listCutOffOptions(null).map((option) => option.value)).toEqual(['every'])
  })
})

describe('getRecurringItemChip', () => {
  const today = '2027-03-10'

  it('handles the start date edges', () => {
    expect(getRecurringItemChip({ start_date: '2027-03-10', end_date: null }, today).label).toBe('Active')
    expect(getRecurringItemChip({ start_date: '2027-03-11', end_date: null }, today).label).toBe('Scheduled')
  })

  it('handles the end date edges', () => {
    expect(getRecurringItemChip({ start_date: '2027-01-01', end_date: '2027-03-10' }, today).label).toBe('Active')
    expect(getRecurringItemChip({ start_date: '2027-01-01', end_date: '2027-03-09' }, today).label).toBe('Ended')
  })
})

describe('text helpers', () => {
  it('shows an open-ended range', () => {
    expect(formatRecurringDates({ start_date: '2027-01-01', end_date: null })).toBe('Jan 1, 2027 – Open-ended')
    expect(formatRecurringDates({ start_date: '2027-01-01', end_date: '2027-06-30' })).toBe('Jan 1, 2027 – Jun 30, 2027')
  })

  it('words the delete message', () => {
    expect(buildRecurringItemDeleteMessage({ pay_item_type: { name: 'Rice allowance' } })).toContain('Rice allowance')
  })

  it('words the locked note with and without a minimum end date', () => {
    expect(USED_IN_PAYROLL_CHIP.label).toBe('Used in payroll')
    expect(buildLockedItemNote({ min_end_date: '2031-03-15' })).toBe(
      'An approved payroll used this item. Only its end date can change, to Mar 15, 2031 or later.',
    )
    expect(buildLockedItemNote({ min_end_date: null })).toBe('An approved payroll used this item. Only its end date can change.')
  })
})
