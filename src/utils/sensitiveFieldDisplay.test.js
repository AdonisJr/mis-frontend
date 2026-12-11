import { describe, it, expect } from 'vitest'
import {
  BANK_ACCOUNT_KEYS,
  GOVERNMENT_ID_KEYS,
  SENSITIVE_FIELDS,
  addRevealedValue,
  getSensitiveDisplayValue,
  getSensitiveFieldLabel,
  isMaskedValue,
  removeRevealedValue,
} from '@/utils/sensitiveFieldDisplay.js'

describe('sensitive field catalog', () => {
  it('lists the five backend reveal fields and splits them into ids and bank', () => {
    expect(SENSITIVE_FIELDS.map((sensitiveField) => sensitiveField.key)).toEqual([
      'tin',
      'sss_no',
      'philhealth_no',
      'pagibig_mid',
      'bank_account_no',
    ])
    expect(GOVERNMENT_ID_KEYS).toEqual(['tin', 'sss_no', 'philhealth_no', 'pagibig_mid'])
    expect(BANK_ACCOUNT_KEYS).toEqual(['bank_account_no'])
    expect(Object.isFrozen(SENSITIVE_FIELDS)).toBe(true)
  })
})

describe('getSensitiveDisplayValue', () => {
  it('prefers the revealed value, then the masked one, then the empty label', () => {
    expect(getSensitiveDisplayValue('•••-789', '123456789')).toBe('123456789')
    expect(getSensitiveDisplayValue('•••-789', undefined)).toBe('•••-789')
    expect(getSensitiveDisplayValue(null, undefined)).toBe('—')
  })
})

describe('isMaskedValue', () => {
  it('detects the mask character only', () => {
    expect(isMaskedValue('•••-•••-789')).toBe(true)
    expect(isMaskedValue('123456789')).toBe(false)
    expect(isMaskedValue(null)).toBe(false)
  })
})

describe('revealed values', () => {
  it('adds a revealed value without changing the original object', () => {
    const original = { tin: '111' }
    const next = addRevealedValue(original, { field: 'sss_no', value: '222' })
    expect(next).toEqual({ tin: '111', sss_no: '222' })
    expect(original).toEqual({ tin: '111' })
  })

  it('removes a revealed value without changing the original object', () => {
    const original = { tin: '111', sss_no: '222' }
    expect(removeRevealedValue(original, 'tin')).toEqual({ sss_no: '222' })
    expect(original).toEqual({ tin: '111', sss_no: '222' })
  })
})

describe('getSensitiveFieldLabel', () => {
  it('returns the label or the raw key', () => {
    expect(getSensitiveFieldLabel('pagibig_mid')).toBe('Pag-IBIG MID')
    expect(getSensitiveFieldLabel('other')).toBe('other')
  })
})
