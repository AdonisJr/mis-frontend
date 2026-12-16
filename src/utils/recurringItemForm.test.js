import { describe, it, expect } from 'vitest'
import {
  PAY_AMOUNT_MAX_CENTS,
  LOCKED_END_DATE_MESSAGE,
  buildFormFromRecurringItem,
  buildLockedItemPayload,
  buildRecurringItemPayload,
  createEmptyRecurringItemForm,
  findAmountError,
  findLockedItemErrors,
  findRecurringItemErrors,
} from '@/utils/recurringItemForm.js'

function buildForm(overrides) {
  return { ...createEmptyRecurringItemForm('2027-01-01'), pay_item_type_id: '4', amount: '1000', ...overrides }
}

describe('recurring item form', () => {
  it('starts per period, every cut-off, from today', () => {
    expect(createEmptyRecurringItemForm('2027-01-01')).toEqual({
      pay_item_type_id: '',
      amount: '',
      amount_basis: 'per_period',
      cutoff: 'every',
      start_date: '2027-01-01',
      end_date: '',
    })
  })

  it('builds from a record, turning a null end date into an empty string', () => {
    const itemForm = buildFormFromRecurringItem({
      pay_item_type: { id: 4 },
      amount: '1000.00',
      amount_basis: 'per_month',
      cutoff: 'second',
      start_date: '2027-01-01',
      end_date: null,
    })
    expect(itemForm).toEqual({
      pay_item_type_id: '4',
      amount: '1000.00',
      amount_basis: 'per_month',
      cutoff: 'second',
      start_date: '2027-01-01',
      end_date: '',
    })
  })

  it('needs a type', () => {
    expect(findRecurringItemErrors(buildForm({ pay_item_type_id: '' }), 'semi_monthly').pay_item_type_id).toBeDefined()
    expect(findRecurringItemErrors(buildForm(), 'semi_monthly')).toEqual({})
  })

  it('checks the amount', () => {
    for (const amount of ['0', '-1', '1.234', 'abc', '1000000000.00', '']) {
      expect(findRecurringItemErrors(buildForm({ amount }), 'monthly').amount).toBeDefined()
    }
    for (const amount of ['0.01', '999999999.99']) {
      expect(findRecurringItemErrors(buildForm({ amount }), 'monthly').amount).toBeUndefined()
    }
    expect(PAY_AMOUNT_MAX_CENTS).toBe(99999999999)
    expect(findAmountError('5')).toBeNull()
  })

  it('refuses a first cut-off for a monthly schedule and accepts it for semi-monthly', () => {
    expect(findRecurringItemErrors(buildForm({ cutoff: 'first' }), 'monthly').cutoff).toBeDefined()
    expect(findRecurringItemErrors(buildForm({ cutoff: 'first' }), null).cutoff).toBeDefined()
    expect(findRecurringItemErrors(buildForm({ cutoff: 'first' }), 'semi_monthly').cutoff).toBeUndefined()
  })

  it('checks the date edges', () => {
    expect(findRecurringItemErrors(buildForm({ end_date: '2027-01-01' }), 'monthly')).toEqual({})
    expect(findRecurringItemErrors(buildForm({ end_date: '2026-12-31' }), 'monthly').end_date).toBeDefined()
    expect(findRecurringItemErrors(buildForm({ end_date: '' }), 'monthly')).toEqual({})
    expect(findRecurringItemErrors(buildForm({ start_date: '2027-02-30' }), 'monthly').start_date).toBeDefined()
  })

  it('sends the exact keys with converted values', () => {
    expect(buildRecurringItemPayload(buildForm({ amount_basis: 'per_month', end_date: '' }))).toEqual({
      pay_item_type_id: 4,
      amount: '1000.00',
      amount_basis: 'per_month',
      cutoff: 'every',
      start_date: '2027-01-01',
      end_date: null,
    })
    expect(buildRecurringItemPayload(buildForm({ end_date: '2027-12-31' })).end_date).toBe('2027-12-31')
  })

  it('accepts an end date equal to the minimum, refuses one day earlier and accepts none (C14)', () => {
    expect(findLockedItemErrors(buildForm({ end_date: '2027-03-15' }), '2027-03-15')).toEqual({})
    expect(findLockedItemErrors(buildForm({ end_date: '2027-03-14' }), '2027-03-15')).toEqual({
      end_date: [LOCKED_END_DATE_MESSAGE],
    })
    expect(findLockedItemErrors(buildForm({ end_date: '' }), '2027-03-15')).toEqual({})
    expect(findLockedItemErrors(buildForm({ end_date: '2027-01-01' }), null)).toEqual({})
  })

  it('refuses an unreal end date on a locked item', () => {
    expect(findLockedItemErrors(buildForm({ end_date: '2027-02-30' }), '2027-03-15').end_date).toBeDefined()
  })

  it('changes only the end date in the locked payload (C13)', () => {
    const recurringItem = {
      pay_item_type: { id: 4 },
      amount: '1000.00',
      amount_basis: 'per_month',
      cutoff: 'first',
      start_date: '2027-01-01',
      end_date: null,
    }
    expect(buildLockedItemPayload(recurringItem, '2027-12-31')).toEqual({
      pay_item_type_id: 4,
      amount: '1000.00',
      amount_basis: 'per_month',
      cutoff: 'first',
      start_date: '2027-01-01',
      end_date: '2027-12-31',
    })
    expect(buildLockedItemPayload(recurringItem, '').end_date).toBeNull()
  })
})
