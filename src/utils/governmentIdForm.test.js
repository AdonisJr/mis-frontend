import { describe, it, expect } from 'vitest'
import {
  MASKED_VALUE_MESSAGE,
  buildSensitivePayload,
  findSensitiveFieldError,
  stripIdSeparators,
} from '@/utils/governmentIdForm.js'

describe('stripIdSeparators', () => {
  it('removes dashes and spaces', () => {
    expect(stripIdSeparators('123-456 789')).toBe('123456789')
    expect(stripIdSeparators(null)).toBe('')
  })
})

describe('findSensitiveFieldError', () => {
  it('accepts a blank value (the stored one is kept)', () => {
    expect(findSensitiveFieldError('tin', '')).toBe('')
    expect(findSensitiveFieldError('tin', '   ')).toBe('')
  })

  it('accepts a TIN of 9 or 12 digits and refuses 10', () => {
    expect(findSensitiveFieldError('tin', '123-456-789')).toBe('')
    expect(findSensitiveFieldError('tin', '123456789012')).toBe('')
    expect(findSensitiveFieldError('tin', '1234567890')).toBe('TIN must be 9 or 12 digits.')
  })

  it('checks the SSS, PhilHealth and Pag-IBIG lengths at both edges', () => {
    expect(findSensitiveFieldError('sss_no', '1234567890')).toBe('')
    expect(findSensitiveFieldError('sss_no', '123456789')).toBe('SSS no. must be 10 digits.')
    expect(findSensitiveFieldError('philhealth_no', '123456789012')).toBe('')
    expect(findSensitiveFieldError('philhealth_no', '12345678901')).toBe('PhilHealth no. must be 12 digits.')
    expect(findSensitiveFieldError('pagibig_mid', '123456789012')).toBe('')
    expect(findSensitiveFieldError('pagibig_mid', '1234567890123')).toBe('Pag-IBIG MID must be 12 digits.')
  })

  it('refuses letters', () => {
    expect(findSensitiveFieldError('sss_no', '12345678ab')).toBe('SSS no. must be 10 digits.')
  })

  it('accepts a bank account of 6 and 20 digits and refuses 5 and 21', () => {
    expect(findSensitiveFieldError('bank_account_no', '123456')).toBe('')
    expect(findSensitiveFieldError('bank_account_no', '1'.repeat(20))).toBe('')
    const rangeMessage = 'Bank account no. must be 6 to 20 digits.'
    expect(findSensitiveFieldError('bank_account_no', '12345')).toBe(rangeMessage)
    expect(findSensitiveFieldError('bank_account_no', '1'.repeat(21))).toBe(rangeMessage)
  })

  it('refuses a pasted masked value', () => {
    expect(findSensitiveFieldError('tin', '•••-•••-123')).toBe(MASKED_VALUE_MESSAGE)
    expect(findSensitiveFieldError('bank_account_no', '••••1234')).toBe(MASKED_VALUE_MESSAGE)
  })
})

describe('buildSensitivePayload', () => {
  it('keeps only typed keys, digits only', () => {
    const formValues = { tin: '123-456-789', sss_no: '', philhealth_no: '  ', pagibig_mid: '', bank_account_no: '12 34 56' }
    expect(buildSensitivePayload(formValues)).toEqual({ tin: '123456789', bank_account_no: '123456' })
  })

  it('returns an empty object when nothing is typed', () => {
    expect(buildSensitivePayload({ tin: '' })).toEqual({})
  })
})
