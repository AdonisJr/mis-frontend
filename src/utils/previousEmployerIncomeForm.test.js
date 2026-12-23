import { describe, it, expect } from 'vitest'
import {
  EMPLOYER_NAME_REQUIRED_MESSAGE,
  INCOME_AMOUNT_MESSAGE,
  buildFormFromPreviousEmployerIncome,
  buildPreviousEmployerIncomePayload,
  createPreviousEmployerIncomeForm,
  findPreviousEmployerIncomeErrors,
} from '@/utils/previousEmployerIncomeForm.js'

function buildForm(overrides) {
  return { ...createPreviousEmployerIncomeForm('2026'), employer_name: 'Acme Corp', taxable_compensation: '120000.00', ...overrides }
}

describe('previousEmployerIncomeForm', () => {
  it('starts with the year and zero for the optional amounts', () => {
    expect(createPreviousEmployerIncomeForm('2026')).toEqual({
      year: '2026',
      employer_name: '',
      employer_tin: '',
      taxable_compensation: '',
      non_taxable_compensation: '0.00',
      tax_withheld: '0.00',
    })
  })

  it('builds the form from a stored income with strings', () => {
    const incomeForm = buildFormFromPreviousEmployerIncome({
      id: 4,
      year: 2026,
      employer_name: 'Acme Corp',
      employer_tin: null,
      taxable_compensation: '120000.00',
      non_taxable_compensation: '0.00',
      tax_withheld: '9500.00',
    })
    expect(incomeForm).toEqual({
      year: '2026',
      employer_name: 'Acme Corp',
      employer_tin: '',
      taxable_compensation: '120000.00',
      non_taxable_compensation: '0.00',
      tax_withheld: '9500.00',
    })
  })

  it('accepts a complete form', () => {
    expect(findPreviousEmployerIncomeErrors(buildForm())).toEqual({})
  })

  it('checks the year, the name and the TIN length', () => {
    expect(findPreviousEmployerIncomeErrors(buildForm({ year: '1999' }))).toHaveProperty('year')
    expect(findPreviousEmployerIncomeErrors(buildForm({ employer_name: ' ' }))).toEqual({ employer_name: [EMPLOYER_NAME_REQUIRED_MESSAGE] })
    expect(findPreviousEmployerIncomeErrors(buildForm({ employer_name: 'x'.repeat(151) }))).toHaveProperty('employer_name')
    expect(findPreviousEmployerIncomeErrors(buildForm({ employer_tin: '1'.repeat(21) }))).toHaveProperty('employer_tin')
  })

  it('checks every amount from 0.00', () => {
    const incomeErrors = findPreviousEmployerIncomeErrors(buildForm({ taxable_compensation: '', non_taxable_compensation: '-1', tax_withheld: 'abc' }))
    expect(incomeErrors).toEqual({
      taxable_compensation: [INCOME_AMOUNT_MESSAGE],
      non_taxable_compensation: [INCOME_AMOUNT_MESSAGE],
      tax_withheld: [INCOME_AMOUNT_MESSAGE],
    })
    expect(findPreviousEmployerIncomeErrors(buildForm({ tax_withheld: '0' }))).toEqual({})
  })

  it('builds the payload with a numeric year, two-decimal amounts and a null blank TIN', () => {
    expect(buildPreviousEmployerIncomePayload(buildForm({ taxable_compensation: '120000', employer_tin: ' ' }))).toEqual({
      year: 2026,
      employer_name: 'Acme Corp',
      employer_tin: null,
      taxable_compensation: '120000.00',
      non_taxable_compensation: '0.00',
      tax_withheld: '0.00',
    })
    expect(buildPreviousEmployerIncomePayload(buildForm({ employer_tin: ' 123-456 ' })).employer_tin).toBe('123-456')
  })
})
