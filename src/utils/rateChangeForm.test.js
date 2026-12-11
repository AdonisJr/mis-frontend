import { describe, it, expect } from 'vitest'
import {
  EFFECTIVE_DATE_ORDER_MESSAGE,
  buildRateChangePayload,
  createRateChangeForm,
  findRateChangeErrors,
} from '@/utils/rateChangeForm.js'

const LATEST = '2026-06-01'

function buildForm(changes = {}) {
  return { rate: '1234.50', effective_date: '2026-06-02', reason: 'Annual raise', approved_by: '', ...changes }
}

describe('createRateChangeForm', () => {
  it('has no pay basis key and defaults the date to today', () => {
    const rateForm = createRateChangeForm('2026-12-11')
    expect(rateForm).toEqual({ rate: '', effective_date: '2026-12-11', reason: '', approved_by: '' })
    expect(rateForm).not.toHaveProperty('pay_basis')
  })
})

describe('findRateChangeErrors', () => {
  it('accepts a valid form', () => {
    expect(findRateChangeErrors(buildForm(), LATEST)).toEqual({})
  })

  it('refuses a zero, malformed or over-maximum rate', () => {
    expect(findRateChangeErrors(buildForm({ rate: '0' }), LATEST)).toHaveProperty('rate')
    expect(findRateChangeErrors(buildForm({ rate: 'abc' }), LATEST)).toHaveProperty('rate')
    expect(findRateChangeErrors(buildForm({ rate: '10000000000.00' }), LATEST)).toHaveProperty('rate')
    expect(findRateChangeErrors(buildForm({ rate: '9999999999.99' }), LATEST)).toEqual({})
  })

  it('refuses the latest date, accepts the day after and any date without history', () => {
    expect(findRateChangeErrors(buildForm({ effective_date: LATEST }), LATEST)).toEqual({
      effective_date: [EFFECTIVE_DATE_ORDER_MESSAGE],
    })
    expect(findRateChangeErrors(buildForm({ effective_date: '2026-06-02' }), LATEST)).toEqual({})
    expect(findRateChangeErrors(buildForm({ effective_date: '2000-01-01' }), null)).toEqual({})
  })

  it('requires a reason up to 500 characters and limits approved by to 150', () => {
    expect(findRateChangeErrors(buildForm({ reason: '' }), LATEST)).toHaveProperty('reason')
    expect(findRateChangeErrors(buildForm({ reason: 'x'.repeat(501) }), LATEST)).toHaveProperty('reason')
    expect(findRateChangeErrors(buildForm({ reason: 'x'.repeat(500) }), LATEST)).toEqual({})
    expect(findRateChangeErrors(buildForm({ approved_by: 'x'.repeat(151) }), LATEST)).toHaveProperty('approved_by')
    expect(findRateChangeErrors(buildForm({ approved_by: 'x'.repeat(150) }), LATEST)).toEqual({})
  })
})

describe('buildRateChangePayload', () => {
  it('sends exactly the four contract keys with the rate as a 2-decimal string', () => {
    const rateChangePayload = buildRateChangePayload(buildForm({ rate: ' 1234.5 ', approved_by: ' ' }))
    expect(rateChangePayload).toEqual({
      rate: '1234.50',
      effective_date: '2026-06-02',
      reason: 'Annual raise',
      approved_by: null,
    })
    expect(Object.keys(rateChangePayload)).toEqual(['rate', 'effective_date', 'reason', 'approved_by'])
  })
})
