import { describe, it, expect } from 'vitest'
import {
  CEILING_AMOUNT_MESSAGE,
  buildTaxExemptionCeilingPayload,
  createTaxExemptionCeilingForm,
  findTaxExemptionCeilingErrors,
} from '@/utils/taxExemptionCeilingForm.js'

function buildForm(overrides) {
  return { ...createTaxExemptionCeilingForm(), amount: '90000.00', effective_from: '2027-01-01', ...overrides }
}

describe('taxExemptionCeilingForm', () => {
  it('starts with the one mirrored key and blank amount and date', () => {
    expect(createTaxExemptionCeilingForm()).toEqual({ key: 'thirteenth_month_and_other_benefits', amount: '', effective_from: '' })
  })

  it('accepts a complete form and refuses an unknown key or an unreal date', () => {
    expect(findTaxExemptionCeilingErrors(buildForm())).toEqual({})
    expect(findTaxExemptionCeilingErrors(buildForm({ key: 'bonus' }))).toHaveProperty('key')
    expect(findTaxExemptionCeilingErrors(buildForm({ effective_from: '2027-02-30' }))).toHaveProperty('effective_from')
    expect(findTaxExemptionCeilingErrors(buildForm({ effective_from: '' }))).toHaveProperty('effective_from')
  })

  it('refuses 0.00 and accepts 0.01 as an amount', () => {
    expect(findTaxExemptionCeilingErrors(buildForm({ amount: '0.00' }))).toEqual({ amount: [CEILING_AMOUNT_MESSAGE] })
    expect(findTaxExemptionCeilingErrors(buildForm({ amount: '' }))).toEqual({ amount: [CEILING_AMOUNT_MESSAGE] })
    expect(findTaxExemptionCeilingErrors(buildForm({ amount: '0.01' }))).toEqual({})
  })

  it('builds the payload with a two-decimal amount', () => {
    expect(buildTaxExemptionCeilingPayload(buildForm({ amount: ' 95000 ' }))).toEqual({
      key: 'thirteenth_month_and_other_benefits',
      amount: '95000.00',
      effective_from: '2027-01-01',
    })
  })
})
