import { describe, it, expect } from 'vitest'
import {
  applyDefaultPaymentAccount,
  buildLinePaymentPayload,
  buildPaymentPayload,
  createPaymentForm,
  findPaymentFormErrors,
} from '@/utils/payrollPaymentForm.js'

const RUN = { pay_date: '2030-09-20' }

function buildForm(overrides = {}) {
  return { ...createPaymentForm(RUN, '2030-09-25'), ...overrides }
}

describe('payrollPaymentForm', () => {
  it('starts on today with no account and no reference', () => {
    expect(createPaymentForm(RUN, '2030-09-25')).toEqual({
      payment_date: '2030-09-25',
      bank_account_id: '',
      bank_reference: '',
      payDate: '2030-09-20',
      today: '2030-09-25',
    })
    expect(createPaymentForm(null, '2030-09-25').payDate).toBe('')
  })

  it('checks both date edges, inclusive', () => {
    expect(findPaymentFormErrors(buildForm({ payment_date: '2030-09-19' })).payment_date).toEqual([
      'The payment date cannot be before the pay date.',
    ])
    expect(findPaymentFormErrors(buildForm({ payment_date: '2030-09-20' }))).toEqual({})
    expect(findPaymentFormErrors(buildForm({ payment_date: '2030-09-25' }))).toEqual({})
    expect(findPaymentFormErrors(buildForm({ payment_date: '2030-09-26' })).payment_date).toEqual([
      'The payment date cannot be in the future.',
    ])
    expect(findPaymentFormErrors(buildForm({ payment_date: '2030-02-30' })).payment_date).toEqual(['Enter a valid payment date.'])
    expect(findPaymentFormErrors(buildForm({ payment_date: '' })).payment_date).toEqual(['Enter a valid payment date.'])
  })

  it('allows a 50 character reference and refuses 51', () => {
    expect(findPaymentFormErrors(buildForm({ bank_reference: 'a'.repeat(50) }))).toEqual({})
    expect(findPaymentFormErrors(buildForm({ bank_reference: 'a'.repeat(51) })).bank_reference).toEqual([
      'The bank reference must be at most 50 characters.',
    ])
  })

  it('builds the whole-run payload from strings and leaves a blank account out', () => {
    const paymentForm = buildForm({ payment_date: '2030-09-20', bank_account_id: '7', bank_reference: ' REF-1 ' })
    expect(buildPaymentPayload(paymentForm)).toEqual({ payment_date: '2030-09-20', bank_account_id: 7, bank_reference: 'REF-1' })
    const hrPayload = buildPaymentPayload(buildForm({ payment_date: '2030-09-20' }))
    expect(hrPayload).toEqual({ payment_date: '2030-09-20', bank_reference: null })
    expect('bank_account_id' in hrPayload).toBe(false)
  })

  it('adds line_ids for one employee', () => {
    expect(buildLinePaymentPayload(buildForm({ payment_date: '2030-09-20', bank_account_id: '7' }), [5])).toEqual({
      payment_date: '2030-09-20',
      bank_account_id: 7,
      bank_reference: null,
      line_ids: [5],
    })
  })

  it('fills the default account into a blank field only', () => {
    expect(applyDefaultPaymentAccount(buildForm(), 9).bank_account_id).toBe('9')
    expect(applyDefaultPaymentAccount(buildForm({ bank_account_id: '3' }), 9).bank_account_id).toBe('3')
    expect(applyDefaultPaymentAccount(buildForm(), null).bank_account_id).toBe('')
  })
})
